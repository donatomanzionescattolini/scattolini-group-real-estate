import {Search} from 'lucide-react';
import {useMemo, useState} from 'react';
import {useAdminContent} from '../admin/AdminContext';
import AreaCard from '../components/areas/AreaCard';
import SectionHeader from '../components/ui/SectionHeader';
import {useTranslation} from '../i18n';

const normalize = (value: string) => value.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');

export default function AreasPage() {
    const {t} = useTranslation();
    const {areas} = useAdminContent();
    const [query, setQuery] = useState('');
    const normalizedQuery = normalize(query.trim());

    const filteredAreas = useMemo(() => {
        const sorted = [...areas].sort((a, b) => a.name.localeCompare(b.name));
        if (!normalizedQuery) return sorted;
        return sorted.filter((area) => normalize(area.name).includes(normalizedQuery));
    }, [areas, normalizedQuery]);

    return (
        <div className="bg-section-bg">
            <section className="site-container py-20">
                <SectionHeader
                    eyebrow={t('areasPage.eyebrow')}
                    title={t('areasPage.title')}
                    description={t('areasPage.description')}
                    align="center"
                />
                <div className="mx-auto mt-10 max-w-xl">
                    <div className="relative">
                        <input
                            type="search"
                            className="h-12 w-full border border-navy/[0.14] bg-white px-4 pr-11 text-sm text-navy placeholder:text-muted focus:border-gold focus:outline-none"
                            placeholder={t('areasPage.searchPlaceholder')}
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                            aria-label={t('areasPage.searchPlaceholder')}
                        />
                        <Search size={16}
                                className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-muted"/>
                    </div>
                </div>
                {filteredAreas.length ? (
                    <div className="mt-12 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
                        {filteredAreas.map((area) => (
                            <AreaCard key={area.id} area={area}/>
                        ))}
                    </div>
                ) : (
                    <p className="mt-12 text-center text-sm text-muted">{t('areasPage.noResults')}</p>
                )}
            </section>
        </div>
    );
}
