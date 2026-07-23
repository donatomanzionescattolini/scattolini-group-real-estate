import {useEffect} from 'react';
import {useLocation} from 'react-router-dom';

const GA_ID = import.meta.env.VITE_GA_ID;
const CLARITY_ID = import.meta.env.VITE_CLARITY_ID;

declare global {
    interface Window {
        dataLayer?: unknown[];
        gtag?: (...args: unknown[]) => void;
        clarity?: (...args: unknown[]) => void;
    }
}

let scriptsLoaded = false;

/** Inject GA4 + Microsoft Clarity once, if their IDs are configured via env. */
function loadScripts() {
    if (scriptsLoaded || typeof document === 'undefined') return;
    scriptsLoaded = true;

    // ── Google Analytics 4 (gtag.js) ──────────────────────────────────────────
    if (GA_ID) {
        const gtagScript = document.createElement('script');
        gtagScript.async = true;
        gtagScript.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
        document.head.appendChild(gtagScript);

        window.dataLayer = window.dataLayer || [];
        window.gtag = (...args: unknown[]) => {
            window.dataLayer!.push(args);
        };
        window.gtag('js', new Date());
        // SPA: disable automatic page_view, we send them on route change instead.
        window.gtag('config', GA_ID, {send_page_view: false});
    }

    // ── Microsoft Clarity (free heatmaps & session replay) ────────────────────
    if (CLARITY_ID) {
        const clarity = ((...args: unknown[]) => {
            const queue = (clarity as unknown as { q: unknown[] }).q;
            queue.push(args);
        }) as Window['clarity'] & { q: unknown[] };
        clarity.q = clarity.q || [];
        window.clarity = window.clarity || clarity;

        const tag = document.createElement('script');
        tag.async = true;
        tag.src = `https://www.clarity.ms/tag/${CLARITY_ID}`;
        const first = document.getElementsByTagName('script')[0];
        first?.parentNode?.insertBefore(tag, first);
    }
}

/**
 * Loads Google Analytics 4 and Microsoft Clarity and reports virtual page
 * views on every client-side route change. No-ops when the corresponding env
 * vars are absent, so local/dev builds stay clean.
 */
export default function Analytics() {
    const {pathname, search} = useLocation();

    useEffect(() => {
        loadScripts();
    }, []);

    useEffect(() => {
        if (GA_ID && window.gtag) {
            window.gtag('event', 'page_view', {
                page_path: pathname + search,
                page_location: window.location.href,
                page_title: document.title,
            });
        }
    }, [pathname, search]);

    return null;
}

