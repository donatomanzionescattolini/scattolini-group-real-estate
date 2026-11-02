import {mediaUrl} from '../../config/media';
import {useMemo} from 'react';
import {useLocation, useParams} from 'react-router-dom';
import {useAdminContent} from '../../admin/AdminContext';
import {blogPosts, getPostById} from '../../data/blog';
import {contactFaq, homeFaq} from '../../data/faq';
import {localize, localizeBody} from '../../data/localize';
import {testimonials} from '../../data/testimonials';
import {useTranslation} from '../../i18n';

const SITE_URL = 'https://www.scattolinigroup.com';
const ORG_ID = `${SITE_URL}/#organization`;
const WEBSITE_ID = `${SITE_URL}/#website`;
const DEFAULT_IMAGE = mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/elda/elda.jpg');

const ORGANIZATION = {
    '@type': ['RealEstateAgent', 'LocalBusiness'],
    '@id': ORG_ID,
    name: 'Scattolini Group',
    url: SITE_URL,
    description:
        'Boutique luxury real estate advisory in Miami and South Florida, serving discerning international buyers and investors in Spanish, English, Portuguese, and Italian.',
    slogan: 'South Florida Luxury Real Estate, Advisory-First.',
    foundingDate: '2010',
    founder: {
        '@type': 'Person',
        name: 'Elda Scattolini',
        jobTitle: 'Founder & Broker',
    },
    numberOfEmployees: {'@type': 'QuantitativeValue', value: 14},
    logo: {
        '@type': 'ImageObject',
        url: `${SITE_URL}/brand/logo.png`,
        width: 400,
        height: 400,
    },
    image: DEFAULT_IMAGE,
    telephone: '+13053815120',
    email: 'information@scattolinigroup.com',
    contactPoint: [
        {
            '@type': 'ContactPoint',
            contactType: 'sales',
            telephone: '+13053815120',
            email: 'information@scattolinigroup.com',
            availableLanguage: ['Spanish', 'English', 'Portuguese', 'Italian'],
            areaServed: 'US',
        },
    ],
    address: {
        '@type': 'PostalAddress',
        streetAddress: '12750 NW 17th Street, Suite 222',
        addressLocality: 'Miami',
        addressRegion: 'FL',
        postalCode: '33182',
        addressCountry: 'US',
    },
    geo: {
        '@type': 'GeoCoordinates',
        latitude: 25.7893,
        longitude: -80.3528,
    },
    openingHoursSpecification: [
        {
            '@type': 'OpeningHoursSpecification',
            dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
            opens: '09:00',
            closes: '17:00',
        },
    ],
    sameAs: [
        'https://www.instagram.com/scattolinigroup/',
        'https://www.facebook.com/scattolinigroup',
        'https://www.linkedin.com/company/scattolini-group',
    ],
    areaServed: {'@type': 'State', name: 'Florida', address: {'@type': 'PostalAddress', addressCountry: 'US'}},
    knowsLanguage: ['es', 'en', 'pt', 'it'],
    knowsAbout: [
        'Luxury real estate',
        'Pre-construction condominiums',
        'Miami real estate market',
        'South Florida waterfront properties',
        'International buyer representation',
        'Real estate investment advisory',
        'Branded residences',
        'FIRPTA guidance for foreign nationals',
    ],
    priceRange: '$$$',
};

const WEBSITE = {
    '@type': 'WebSite',
    '@id': WEBSITE_ID,
    name: 'Scattolini Group',
    url: SITE_URL,
    publisher: {'@id': ORG_ID},
    inLanguage: ['es', 'en'],
    potentialAction: {
        '@type': 'SearchAction',
        target: {
            '@type': 'EntryPoint',
            urlTemplate: `${SITE_URL}/projects?search={search_term_string}`,
        },
        'query-input': 'required name=search_term_string',
    },
};

/** Parse a price string like "$2.4M" into a numeric value. */
function parsePrice(price: string | undefined): number | null {
    if (!price) return null;
    const clean = price.replace(/[$,\s]/g, '');
    const m = clean.match(/^([\d.]+)([KkMmBb]?)$/);
    if (!m) return null;
    const base = parseFloat(m[1]);
    const mult = {k: 1_000, m: 1_000_000, b: 1_000_000_000}[m[2].toLowerCase()] ?? 1;
    return Math.round(base * mult);
}

function buildFaqSchema(items: typeof homeFaq, lang: 'es' | 'en') {
    return {
        '@type': 'FAQPage',
        mainEntity: items.map((item) => ({
            '@type': 'Question',
            name: item.question[lang],
            acceptedAnswer: {
                '@type': 'Answer',
                text: item.answer[lang],
            },
        })),
    };
}

function buildReviewSchema(items: typeof testimonials, lang: 'es' | 'en') {
    const ratings = items.map((item) => item.rating);
    const average = ratings.reduce((sum, value) => sum + value, 0) / ratings.length;
    return {
        '@type': ['RealEstateAgent', 'LocalBusiness'],
        '@id': ORG_ID,
        aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: Number(average.toFixed(1)),
            reviewCount: items.length,
            bestRating: 5,
            worstRating: 1,
        },
        review: items.map((item) => ({
            '@type': 'Review',
            author: {'@type': 'Person', name: item.name},
            reviewRating: {
                '@type': 'Rating',
                ratingValue: item.rating,
                bestRating: 5,
                worstRating: 1,
            },
            reviewBody: item.quote[lang],
        })),
    };
}

function buildBreadcrumbSchema(items: Array<{ name: string; url: string }>) {
    return {
        '@type': 'BreadcrumbList',
        itemListElement: items.map((item, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            name: item.name,
            item: item.url,
        })),
    };
}

export default function JsonLd() {
    const {pathname} = useLocation();
    const params = useParams();
    const {lang, t} = useTranslation();
    const {projects, areas, agents} = useAdminContent();

    const schemas = useMemo(() => {
        const graph: object[] = [ORGANIZATION, WEBSITE];

        // ── Homepage ─────────────────────────────────────────────────────────────
        if (pathname === '/') {
            graph.push(buildFaqSchema(homeFaq, lang));

            // Ratings & reviews (rendered on the homepage testimonials section)
            if (testimonials.length > 0) {
                graph.push(buildReviewSchema(testimonials, lang));
            }

            // ItemList of featured projects for the homepage
            const featured = projects.filter((p) => p.featured);
            if (featured.length > 0) {
                graph.push({
                    '@type': 'ItemList',
                    name: lang === 'es' ? 'Desarrollos Destacados — Sur de Florida' : 'Featured Developments — South Florida',
                    numberOfItems: featured.length,
                    itemListElement: featured.map((p, i) => ({
                        '@type': 'ListItem',
                        position: i + 1,
                        url: `${SITE_URL}/projects/${p.id}`,
                        name: p.name,
                    })),
                });
            }
            return graph;
        }

        // ── Projects listing ─────────────────────────────────────────────────────
        if (pathname === '/projects') {
            graph.push({
                '@type': 'ItemList',
                name: lang === 'es' ? 'Todos los Desarrollos — Sur de Florida' : 'All Developments — South Florida',
                description: lang === 'es'
                    ? 'Portafolio completo de desarrollos residenciales de lujo en el Sur de Florida'
                    : 'Complete portfolio of luxury residential developments in South Florida',
                numberOfItems: projects.length,
                itemListElement: projects.slice(0, 50).map((p, i) => ({
                    '@type': 'ListItem',
                    position: i + 1,
                    url: `${SITE_URL}/projects/${encodeURIComponent(p.id)}`,
                    name: p.name,
                })),
            });
            return graph;
        }

        // ── Project detail ────────────────────────────────────────────────────────
        if (pathname.startsWith('/projects/') && params.projectId) {
            const project = projects.find((p) => p.id === params.projectId);
            if (project) {
                const price = parsePrice(project.priceFrom);
                const breadcrumbItems = [
                    {name: t('projectDetail.breadcrumbHome'), url: SITE_URL},
                    {name: t('projectDetail.breadcrumbProjects'), url: `${SITE_URL}/projects`},
                    {name: project.name, url: `${SITE_URL}/projects/${encodeURIComponent(project.id)}`},
                ];
                graph.push(buildBreadcrumbSchema(breadcrumbItems));

                const apartmentSchema: Record<string, unknown> = {
                    '@type': 'ApartmentComplex',
                    '@id': `${SITE_URL}/projects/${encodeURIComponent(project.id)}`,
                    name: project.name,
                    description: localize(project.description, lang),
                    url: `${SITE_URL}/projects/${encodeURIComponent(project.id)}`,
                    image: project.image,
                    address: {
                        '@type': 'PostalAddress',
                        addressLocality: project.areaName,
                        addressRegion: 'FL',
                        addressCountry: 'US',
                    },
                    ...(project.address && {streetAddress: project.address}),
                    ...(project.floors && {numberOfFloors: project.floors}),
                    containedInPlace: {
                        '@type': 'Place',
                        name: project.areaName,
                        url: `${SITE_URL}/areas/${project.areaId}`,
                    },
                    amenityFeature: project.amenities.map((a) => ({
                        '@type': 'LocationFeatureSpecification',
                        name: localize(a, lang),
                        value: true,
                    })),
                };

                if (price) {
                    const unitCount = project.units ? parseInt(localize(project.units, 'en'), 10) : undefined;
                    apartmentSchema.offers = {
                        '@type': 'AggregateOffer',
                        lowPrice: price,
                        priceCurrency: 'USD',
                        ...(unitCount && {offerCount: unitCount}),
                    };
                }

                graph.push(apartmentSchema);
            }
            return graph;
        }

        // ── Areas listing ─────────────────────────────────────────────────────────
        if (pathname === '/areas') {
            graph.push({
                '@type': 'ItemList',
                name: lang === 'es' ? 'Mercados Inmobiliarios — Sur de Florida' : 'Real Estate Markets — South Florida',
                description: lang === 'es'
                    ? 'Los vecindarios más exclusivos del Sur de Florida'
                    : "South Florida's most exclusive neighborhoods",
                numberOfItems: areas.length,
                itemListElement: areas.map((a, i) => ({
                    '@type': 'ListItem',
                    position: i + 1,
                    url: `${SITE_URL}/areas/${a.id}`,
                    name: a.name,
                })),
            });
            return graph;
        }

        // ── Area detail ───────────────────────────────────────────────────────────
        if (pathname.startsWith('/areas/') && params.areaId) {
            const area = areas.find((a) => a.id === params.areaId);
            if (area) {
                const breadcrumbItems = [
                    {name: lang === 'es' ? 'Inicio' : 'Home', url: SITE_URL},
                    {name: lang === 'es' ? 'Mercados' : 'Markets', url: `${SITE_URL}/areas`},
                    {name: area.name, url: `${SITE_URL}/areas/${area.id}`},
                ];
                graph.push(buildBreadcrumbSchema(breadcrumbItems));

                graph.push({
                    '@type': 'Place',
                    '@id': `${SITE_URL}/areas/${area.id}`,
                    name: area.name,
                    description: localize(area.description, lang),
                    url: `${SITE_URL}/areas/${area.id}`,
                    image: area.bannerImage,
                    address: {
                        '@type': 'PostalAddress',
                        addressLocality: area.name,
                        addressRegion: 'FL',
                        addressCountry: 'US',
                    },
                    containedInPlace: {
                        '@type': 'State',
                        name: 'Florida',
                        address: {'@type': 'PostalAddress', addressCountry: 'US'},
                    },
                });

                const areaProjects = projects.filter((p) => p.areaId === area.id);
                if (areaProjects.length > 0) {
                    graph.push({
                        '@type': 'ItemList',
                        name: lang === 'es' ? `Desarrollos en ${area.name}` : `Developments in ${area.name}`,
                        numberOfItems: areaProjects.length,
                        itemListElement: areaProjects.map((p, i) => ({
                            '@type': 'ListItem',
                            position: i + 1,
                            url: `${SITE_URL}/projects/${encodeURIComponent(p.id)}`,
                            name: p.name,
                        })),
                    });
                }
            }
            return graph;
        }

        // ── Blog listing ──────────────────────────────────────────────────────────
        if (pathname === '/blog') {
            graph.push({
                '@type': 'Blog',
                '@id': `${SITE_URL}/blog`,
                name: lang === 'es' ? 'Análisis de Mercado — Scattolini Group' : 'Market Insights — Scattolini Group',
                description: lang === 'es'
                    ? 'Perspectivas sobre el mercado inmobiliario del Sur de Florida para compradores e inversores internacionales'
                    : 'South Florida real estate market perspectives for international buyers and investors',
                url: `${SITE_URL}/blog`,
                publisher: {'@id': ORG_ID},
                blogPost: blogPosts.slice(0, 20).map((post) => ({
                    '@type': 'BlogPosting',
                    headline: post.title[lang],
                    url: `${SITE_URL}/blog/${post.id}`,
                    datePublished: post.publishedAt,
                    image: post.image,
                })),
            });
            return graph;
        }

        // ── Blog post ─────────────────────────────────────────────────────────────
        if (pathname.startsWith('/blog/') && params.postId) {
            const post = getPostById(params.postId);
            if (post) {
                const paragraphs = localizeBody(post.body, lang).filter((p) => !p.startsWith('## '));
                const bodyText = paragraphs.join(' ');

                const breadcrumbItems = [
                    {name: lang === 'es' ? 'Inicio' : 'Home', url: SITE_URL},
                    {name: lang === 'es' ? 'Análisis' : 'Insights', url: `${SITE_URL}/blog`},
                    {name: post.title[lang], url: `${SITE_URL}/blog/${post.id}`},
                ];
                graph.push(buildBreadcrumbSchema(breadcrumbItems));

                graph.push({
                    '@type': 'BlogPosting',
                    '@id': `${SITE_URL}/blog/${post.id}`,
                    headline: post.title[lang],
                    description: post.excerpt[lang],
                    articleBody: bodyText,
                    url: `${SITE_URL}/blog/${post.id}`,
                    image: {
                        '@type': 'ImageObject',
                        url: post.image,
                        width: 2400,
                        height: 1600,
                    },
                    datePublished: post.publishedAt,
                    dateModified: post.publishedAt,
                    inLanguage: lang,
                    author: {
                        '@type': 'Organization',
                        name: 'Scattolini Group',
                        '@id': ORG_ID,
                    },
                    publisher: {'@id': ORG_ID},
                    mainEntityOfPage: {
                        '@type': 'WebPage',
                        '@id': `${SITE_URL}/blog/${post.id}`,
                    },
                    timeRequired: `PT${post.readMinutes}M`,
                });
            }
            return graph;
        }

        // ── Team ──────────────────────────────────────────────────────────────────
        if (pathname === '/team') {
            graph.push(buildBreadcrumbSchema([
                {name: lang === 'es' ? 'Inicio' : 'Home', url: SITE_URL},
                {name: lang === 'es' ? 'Equipo' : 'Team', url: `${SITE_URL}/team`},
            ]));

            graph.push({
                '@type': 'ItemList',
                name: lang === 'es' ? 'Equipo — Scattolini Group' : 'Team — Scattolini Group',
                numberOfItems: agents.length,
                itemListElement: agents.map((agent, i) => ({
                    '@type': 'ListItem',
                    position: i + 1,
                    item: {
                        '@type': 'Person',
                        '@id': `${SITE_URL}/team#${agent.id}`,
                        name: `${agent.firstName} ${agent.lastName}`,
                        jobTitle: agent.role[lang],
                        image: agent.photo,
                        worksFor: {'@id': ORG_ID},
                        ...(agent.email && {email: agent.email}),
                        ...(agent.phone && {telephone: agent.phone}),
                    },
                })),
            });
            return graph;
        }

        // ── Contact ───────────────────────────────────────────────────────────────
        if (pathname === '/contact') {
            graph.push(buildBreadcrumbSchema([
                {name: lang === 'es' ? 'Inicio' : 'Home', url: SITE_URL},
                {name: lang === 'es' ? 'Contacto' : 'Contact', url: `${SITE_URL}/contact`},
            ]));
            graph.push(buildFaqSchema([...homeFaq, ...contactFaq], lang));
            return graph;
        }

        return graph;
    }, [pathname, params, lang, t, projects, areas, agents]);

    const json = JSON.stringify({'@context': 'https://schema.org', '@graph': schemas});

    return (
        <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{__html: json}}
        />
    );
}
