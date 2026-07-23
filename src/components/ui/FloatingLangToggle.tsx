import {useTranslation} from '../../i18n';

/**
 * Floating language pill shown on mobile only (hidden on lg+).
 * Sits at the bottom-left so it never overlaps the FloatingContact buttons (bottom-right).
 */
export default function FloatingLangToggle() {
    const {lang, setLang} = useTranslation();

    return (
        <div
            className="fixed bottom-6 left-6 z-40 flex items-center border border-navy/[0.12] bg-white shadow-card lg:hidden">
            <button
                type="button"
                onClick={() => setLang('es')}
                className={`px-3 py-2 text-xs font-semibold uppercase tracking-editorial transition-colors ${
                    lang === 'es' ? 'bg-navy text-cream' : 'text-muted hover:text-navy'
                }`}
                aria-pressed={lang === 'es'}
                aria-label="Español"
            >
                ES
            </button>
            <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-3 py-2 text-xs font-semibold uppercase tracking-editorial transition-colors ${
                    lang === 'en' ? 'bg-navy text-cream' : 'text-muted hover:text-navy'
                }`}
                aria-pressed={lang === 'en'}
                aria-label="English"
            >
                EN
            </button>
        </div>
    );
}
