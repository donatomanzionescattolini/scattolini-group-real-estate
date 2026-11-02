import {mediaUrl} from '../config/media';
import {useAdminContent} from '../admin/AdminContext';
import AgentCard from '../components/team/AgentCard';
import SectionHeader from '../components/ui/SectionHeader';
import {useTranslation} from '../i18n';

const TEAM_HERO_BG = mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/asociados/backgroundImage.jpg');

export default function TeamPage() {
    const {t} = useTranslation();
    const {agents} = useAdminContent();

    return (
        <div className="bg-section-bg">
            {/* Hero banner */}
            <div className="relative isolate max-h-[60vh] overflow-hidden bg-deep">
                <img
                    src={TEAM_HERO_BG}
                    alt="Scattolini Group Associates"
                    className="block h-auto max-h-[60vh] w-full object-cover object-center"
                />
                <div className="pointer-events-none absolute inset-0 bg-deep/[0.35]"/>
            </div>

            <section className="site-container py-20">
                <SectionHeader
                    eyebrow={t('teamPage.eyebrow')}
                    title={t('teamPage.title')}
                    description={t('teamPage.description')}
                    align="center"
                />
                <div className="mt-14 grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
                    {agents.map((agent) => (
                        <AgentCard key={agent.id} agent={agent}/>
                    ))}
                </div>
            </section>
        </div>
    );
}

