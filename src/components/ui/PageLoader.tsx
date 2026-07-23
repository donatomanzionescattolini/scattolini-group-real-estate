import {getTranslation} from '../../i18n';

function readLang() {
    try {
        const stored = localStorage.getItem('scattolini-lang');
        if (stored === 'es' || stored === 'en') return stored as 'es' | 'en';
    } catch {
        /* ignore */
    }
    return 'es' as const;
}

export default function PageLoader() {
    const lang = readLang();
    return (
        <div className="flex min-h-[40vh] items-center justify-center">
            <div className="flex flex-col items-center gap-4">
                <div
                    className="h-10 w-10 animate-spin rounded-full border-4 border-[rgba(15,27,45,0.12)] border-t-gold"
                    aria-label={getTranslation('a11y.loading', lang)}
                />
                <p className="text-xs uppercase tracking-editorial text-muted">
                    {getTranslation('a11y.loading', lang)}
                </p>
            </div>
        </div>
    );
}
