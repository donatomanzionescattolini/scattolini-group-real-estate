import {ArrowRight, Compass, Home} from 'lucide-react';
import {Link} from 'react-router-dom';
import {useTranslation} from '../i18n';

export default function NotFoundPage() {
    const {t} = useTranslation();

    return (
        <div className="bg-section-bg">
            <section
                className="site-container flex min-h-[60vh] flex-col items-center justify-center py-24 text-center">
                <p className="editorial-label">{t('notFound.eyebrow')}</p>
                <h1 className="mt-5 text-5xl text-navy sm:text-6xl">{t('notFound.title')}</h1>
                <div className="mx-auto mt-6 h-px w-24 bg-gold"/>
                <p className="mt-6 max-w-xl text-base leading-8 text-muted">{t('notFound.description')}</p>
                <div className="mt-10 flex flex-col gap-4 sm:flex-row">
                    <Link className="button-primary" to="/">
                        <Home size={16}/>
                        {t('notFound.backHome')}
                    </Link>
                    <Link className="button-secondary-light" to="/projects">
                        {t('notFound.exploreProjects')}
                        <ArrowRight size={16}/>
                    </Link>
                    <Link className="button-secondary-light" to="/areas">
                        <Compass size={16}/>
                        {t('notFound.exploreAreas')}
                    </Link>
                </div>
            </section>
        </div>
    );
}
