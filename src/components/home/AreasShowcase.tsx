import {useAdminContent} from '../../admin/AdminContext';
import {useTranslation} from '../../i18n';
import AreaCard from '../areas/AreaCard';
import ScrollReveal from '../ui/ScrollReveal';
import SectionHeader from '../ui/SectionHeader';

const spotlightAreas = ['brickell', 'miami-beach', 'edgewater', 'coral-gables', 'coconut-grove', 'sunny-isles', 'wynwood', 'downtown'];

export default function AreasShowcase() {
    const {t} = useTranslation();
    const {areas} = useAdminContent();

    const showcaseAreas = spotlightAreas
        .map((id) => areas.find((area) => area.id === id))
        .filter((area): area is NonNullable<typeof area> => Boolean(area))
        .sort((a, b) => a.name.localeCompare(b.name));

    return (
        <section className="bg-section-bg py-24">
            <div className="site-container">
                <ScrollReveal>
                    <SectionHeader
                        eyebrow={t('areasShowcase.eyebrow')}
                        title={t('areasShowcase.title')}
                        description={t('areasShowcase.description')}
                    />
                </ScrollReveal>
                <div className="mt-12 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
                    {showcaseAreas.map((area, index) => (
                        <ScrollReveal key={area.id} delay={index * 60}>
                            <AreaCard area={area}/>
                        </ScrollReveal>
                    ))}
                </div>
            </div>
        </section>
    );
}

