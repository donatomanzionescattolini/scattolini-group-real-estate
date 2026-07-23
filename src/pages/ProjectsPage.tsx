import {useMemo} from 'react';
import {useSearchParams} from 'react-router-dom';
import {useAdminContent} from '../admin/AdminContext';
import ProjectCard from '../components/projects/ProjectCard';
import ProjectFilter from '../components/projects/ProjectFilter';
import SectionHeader from '../components/ui/SectionHeader';
import {Project} from '../data/types';
import {useTranslation} from '../i18n';

/** Lowercase and strip diacritics so "Áreas" matches "areas". */
function normalize(value: string): string {
    return value.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');
}

function toTokens(query: string): string[] {
    return normalize(query)
        .replace(/[-_/]+/g, ' ')
        .replace(/[^\p{L}\p{N}\s]/gu, ' ')
        .split(/\s+/)
        .filter(Boolean);
}

function buildSearchText(project: Project): string {
    return normalize([
        project.name,
        project.areaName,
        project.id.replace(/[-_]/g, ' '),
        project.tagline.en,
        project.tagline.es,
    ].join(' '));
}

function scoreProjectMatch(project: Project, query: string, tokens: string[]): number {
    if (!tokens.length) return 0;

    const normalizedQuery = normalize(query.trim());
    const name = normalize(project.name);
    const area = normalize(project.areaName);
    const slug = normalize(project.id.replace(/[-_]/g, ' '));
    const haystack = buildSearchText(project);

    let score = 0;
    if (normalizedQuery && name.includes(normalizedQuery)) score += 8;
    if (normalizedQuery && area.includes(normalizedQuery)) score += 6;

    for (const token of tokens) {
        if (name.includes(token)) score += 4;
        if (area.includes(token)) score += 3;
        if (slug.includes(token)) score += 2;
        if (haystack.includes(token)) score += 1;
    }

    return score;
}

export default function ProjectsPage() {
    const [searchParams, setSearchParams] = useSearchParams();
    const {t} = useTranslation();
    const {areas, projects} = useAdminContent();

    const activeAreaId = searchParams.get('area') ?? 'all';
    const searchQuery = searchParams.get('q') ?? '';

    const areasWithProjects = useMemo(
        () => areas
            .filter((area) => projects.some((project) => project.areaId === area.id))
            .sort((a, b) => a.name.localeCompare(b.name)),
        [areas, projects],
    );

    const visibleProjects = useMemo(() => {
        const tokens = toTokens(searchQuery.trim());
        const filtered = projects.filter((project) => {
            if (activeAreaId !== 'all' && project.areaId !== activeAreaId) return false;

            if (!tokens.length) return true;

            const searchableText = buildSearchText(project);
            return tokens.every((token) => searchableText.includes(token));
        });

        const withScore = filtered.map((project) => ({
            project,
            score: scoreProjectMatch(project, searchQuery, tokens),
        }));

        return withScore
            .sort((a, b) => b.score - a.score || a.project.name.localeCompare(b.project.name))
            .map(({project}) => project);
    }, [activeAreaId, projects, searchQuery]);

    const updateParam = (key: string, value: string) => {
        const next = new URLSearchParams(searchParams);
        if (value === 'all' || value === '') next.delete(key);
        else next.set(key, value);
        setSearchParams(next, {replace: true});
    };

    return (
        <div className="bg-section-bg">
            <section className="site-container py-20">
                <SectionHeader
                    eyebrow={t('projectsPage.eyebrow')}
                    title={t('projectsPage.title')}
                    description={t('projectsPage.description')}
                />

                <div className="relative z-20 mt-12">
                    <ProjectFilter
                        areas={areasWithProjects}
                        activeAreaId={activeAreaId}
                        onAreaChange={(areaId) => updateParam('area', areaId)}
                        searchQuery={searchQuery}
                        onSearchChange={(query) => updateParam('q', query)}
                    />
                </div>

                <div className="mt-6 flex items-center justify-between text-sm text-muted">
                    <p>{visibleProjects.length} {t('projectsPage.developmentsCount')}</p>
                    <p>{t('projectsPage.curatedFor')}</p>
                </div>

                <div className="relative z-10 mt-12 grid gap-8 md:grid-cols-2 xl:grid-cols-3">
                    {visibleProjects.map((project) => (
                        <ProjectCard key={project.id} project={project}/>
                    ))}
                </div>
            </section>
        </div>
    );
}
