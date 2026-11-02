import {mediaUrl} from '../../config/media';
import {useEffect} from 'react';
import {matchPath, useLocation} from 'react-router-dom';
import {useAdminContent} from '../../admin/AdminContext';
import {getPostById} from '../../data/blog';
import {Area, Project} from '../../data/types';
import {useTranslation} from '../../i18n';

const SITE_URL = 'https://www.scattolinigroup.com';
const DEFAULT_OG_IMAGE = mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/elda/elda.jpg');

const ROUTE_KEYS: Record<string, string> = {
    '/': 'seo.home',
    '/projects': 'seo.projects',
    '/areas': 'seo.areas',
    '/team': 'seo.team',
    '/contact': 'seo.contact',
    '/blog': 'seo.blog',
    '/privacy': 'seo.privacy',
};

function resolveSeoKey(pathname: string): string {
    if (ROUTE_KEYS[pathname]) return ROUTE_KEYS[pathname];
    if (pathname.startsWith('/projects/')) return 'seo.projectDetail';
    if (pathname.startsWith('/areas/')) return 'seo.areaDetail';
    if (pathname.startsWith('/blog/')) return 'seo.blogPost';
    return 'seo.notFound';
}

function isKnownPath(pathname: string): boolean {
    return resolveSeoKey(pathname) !== 'seo.notFound';
}

function resolveRouteParams(pathname: string): Record<string, string | undefined> {
    return {
        projectId: matchPath('/projects/:projectId', pathname)?.params.projectId,
        areaId: matchPath('/areas/:areaId', pathname)?.params.areaId,
        postId: matchPath('/blog/:postId', pathname)?.params.postId,
    };
}

function resolveDynamicTitle(
    pathname: string,
    params: Record<string, string | undefined>,
    projects: Project[],
    areas: Area[],
    lang: 'es' | 'en',
): string | null {
    if (pathname.startsWith('/projects/') && params.projectId) {
        const project = projects.find((entry) => entry.id === params.projectId);
        if (project) return `${project.name} | Scattolini Group`;
    }
    if (pathname.startsWith('/areas/') && params.areaId) {
        const area = areas.find((entry) => entry.id === params.areaId);
        if (area) return `${area.name} | Scattolini Group`;
    }
    if (pathname.startsWith('/blog/') && params.postId) {
        const post = getPostById(params.postId);
        if (post) return `${post.title[lang]} | Scattolini Group`;
    }
    return null;
}

function resolveOgImage(
    pathname: string,
    params: Record<string, string | undefined>,
    projects: Project[],
    areas: Area[],
): string {
    if (pathname.startsWith('/projects/') && params.projectId) {
        const project = projects.find((entry) => entry.id === params.projectId);
        if (project) return project.image;
    }
    if (pathname.startsWith('/areas/') && params.areaId) {
        const area = areas.find((entry) => entry.id === params.areaId);
        if (area) return area.bannerImage;
    }
    if (pathname.startsWith('/blog/') && params.postId) {
        const post = getPostById(params.postId);
        if (post) return post.image;
    }
    return DEFAULT_OG_IMAGE;
}

function setMeta(selector: string, attr: string, value: string, content: string) {
    let tag = document.querySelector(selector);
    if (!tag) {
        tag = document.createElement('meta');
        tag.setAttribute(attr, value);
        document.head.appendChild(tag);
    }
    tag.setAttribute('content', content);
}

function setLinkTag(rel: string, hreflang: string, href: string) {
    const selector = `link[rel="${rel}"][hreflang="${hreflang}"]`;
    let tag = document.querySelector(selector);
    if (!tag) {
        tag = document.createElement('link');
        tag.setAttribute('rel', rel);
        tag.setAttribute('hreflang', hreflang);
        document.head.appendChild(tag);
    }
    tag.setAttribute('href', href);
}

export default function PageMeta() {
    const {pathname} = useLocation();
    const {lang, t} = useTranslation();
    const {areas, projects} = useAdminContent();
    const params = resolveRouteParams(pathname);

    useEffect(() => {
        document.documentElement.lang = lang;
    }, [lang]);

    useEffect(() => {
        const key = resolveSeoKey(pathname);
        const dynamicTitle = resolveDynamicTitle(pathname, params, projects, areas, lang);
        const title = dynamicTitle ?? t(`${key}.title`);
        const description = t(`${key}.description`);
        const canonicalUrl = `${SITE_URL}${pathname}`;
        const ogImage = resolveOgImage(pathname, params, projects, areas);
        const ogLocale = lang === 'es' ? 'es_US' : 'en_US';
        const ogLocaleAlt = lang === 'es' ? 'en_US' : 'es_US';
        const ogType = pathname.startsWith('/blog/') ? 'article' : 'website';

        // ── document.title ───────────────────────────────────────────────────────
        document.title = title;

        // ── Canonical ────────────────────────────────────────────────────────────
        let canonical = document.querySelector('link[rel="canonical"]');
        if (!canonical) {
            canonical = document.createElement('link');
            canonical.setAttribute('rel', 'canonical');
            document.head.appendChild(canonical);
        }
        canonical.setAttribute('href', canonicalUrl);

        // ── hreflang alternates ──────────────────────────────────────────────────
        // Both languages are served at the same URL (client-side language switch).
        setLinkTag('alternate', 'es', canonicalUrl);
        setLinkTag('alternate', 'en', canonicalUrl);
        setLinkTag('alternate', 'x-default', canonicalUrl);

        // ── meta description ──────────────────────────────────────────────────────
        setMeta('meta[name="description"]', 'name', 'description', description);

        // ── robots — index everything except unknown (404) paths ─────────────────
        setMeta(
            'meta[name="robots"]',
            'name',
            'robots',
            isKnownPath(pathname)
                ? 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
                : 'noindex, follow',
        );

        // ── Open Graph ────────────────────────────────────────────────────────────
        const ogTags: Record<string, string> = {
            'og:title': title,
            'og:description': description,
            'og:type': ogType,
            'og:url': canonicalUrl,
            'og:image': ogImage,
            'og:image:alt': title,
            'og:locale': ogLocale,
            'og:locale:alternate': ogLocaleAlt,
            'og:site_name': 'Scattolini Group',
        };

        Object.entries(ogTags).forEach(([property, content]) => {
            setMeta(`meta[property="${property}"]`, 'property', property, content);
        });

        // ── Twitter / X Cards ─────────────────────────────────────────────────────
        const twitterTags: Record<string, string> = {
            'twitter:card': 'summary_large_image',
            'twitter:site': '@scattolinigroup',
            'twitter:title': title,
            'twitter:description': description,
            'twitter:image': ogImage,
            'twitter:image:alt': title,
        };

        Object.entries(twitterTags).forEach(([name, content]) => {
            setMeta(`meta[name="${name}"]`, 'name', name, content);
        });

        // ── article:* metadata for blog posts (removed elsewhere) ────────────────
        const post = pathname.startsWith('/blog/') && params.postId ? getPostById(params.postId) : null;
        const articleTags: Record<string, string | null> = {
            'article:published_time': post?.publishedAt ?? null,
            'article:modified_time': post?.publishedAt ?? null,
            'article:section': post ? 'Real Estate' : null,
            'article:publisher': post ? 'https://www.facebook.com/scattolinigroup' : null,
        };
        Object.entries(articleTags).forEach(([property, content]) => {
            const existing = document.querySelector(`meta[property="${property}"]`);
            if (content === null) {
                existing?.remove();
            } else {
                setMeta(`meta[property="${property}"]`, 'property', property, content);
            }
        });
    }, [pathname, params, projects, areas, lang, t]);

    return null;
}
