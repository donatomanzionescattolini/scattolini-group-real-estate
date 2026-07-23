const USER_AGENT = 'ScattoliniToolkitBot/1.0 (+https://scattolinigroup.com)';

function toAbsolute(baseUrl, value) {
    if (!value || typeof value !== 'string') return null;
    try {
        return new URL(value, baseUrl).toString();
    } catch {
        return null;
    }
}

function unique(items) {
    return [...new Set(items.filter(Boolean))];
}

function matchMeta(html, name, attr = 'name') {
    const rx = new RegExp(`<meta[^>]*${attr}=["']${name}["'][^>]*content=["']([^"']+)["'][^>]*>`, 'i');
    return html.match(rx)?.[1]?.trim() ?? '';
}

function matchTitle(html) {
    return html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1]?.trim() ?? '';
}

function extractJsonLdObjects(html) {
    const matches = [...html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
    const objects = [];
    for (const m of matches) {
        const raw = m[1]?.trim();
        if (!raw) continue;
        try {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) objects.push(...parsed);
            else if (parsed && typeof parsed === 'object') {
                if (Array.isArray(parsed['@graph'])) objects.push(...parsed['@graph']);
                else objects.push(parsed);
            }
        } catch {
            // ignore malformed blobs
        }
    }
    return objects;
}

function extractLinks(html, baseUrl) {
    const hrefMatches = [...html.matchAll(/<a[^>]*href=["']([^"']+)["'][^>]*>/gi)];
    return unique(hrefMatches.map((m) => toAbsolute(baseUrl, m[1])));
}

function extractImages(html, baseUrl) {
    const srcMatches = [...html.matchAll(/<img[^>]*src=["']([^"']+)["'][^>]*>/gi)];
    return unique(srcMatches.map((m) => toAbsolute(baseUrl, m[1])));
}

function scoreAreaNameFromText(text) {
    const known = [
        'Brickell',
        'Miami Beach',
        'Edgewater',
        'Downtown Miami',
        'Coconut Grove',
        'Coral Gables',
        'Sunny Isles',
        'Wynwood',
        'Fort Lauderdale',
        'West Palm Beach',
        'Aventura',
        'Doral',
        'Pompano Beach',
        'Orlando',
    ];
    const hit = known.find((name) => new RegExp(`\\b${name.replace(/\s+/g, '\\s+')}\\b`, 'i').test(text));
    return hit ?? '';
}

function normalizeName(raw) {
    return raw
        .replace(/\s*\|\s*.*$/, '')
        .replace(/\s*-\s*.*$/, '')
        .replace(/\s+Official.*$/i, '')
        .trim();
}

function guessEntityType(jsonLd, url) {
    const kinds = jsonLd.map((x) => String(x?.['@type'] || '')).join(' ').toLowerCase();
    if (/\bperson\b/.test(kinds)) return 'agent';
    if (/\bplace\b|\bcity\b|\badministrativearea\b/.test(kinds)) return 'area';
    if (/\bapartmentcomplex\b|\bresidence\b|\bresort\b|\bhotel\b/.test(kinds)) return 'project';
    if (/\/team|broker|agent/.test(url.toLowerCase())) return 'agent';
    if (/\/area|\/neighborhood|\/market/.test(url.toLowerCase())) return 'area';
    return 'project';
}

function extractStructuredData(url, html) {
    const title = matchTitle(html);
    const description = matchMeta(html, 'description') || matchMeta(html, 'og:description', 'property');
    const ogImage = matchMeta(html, 'og:image', 'property');
    const ogVideo = matchMeta(html, 'og:video', 'property');
    const jsonLd = extractJsonLdObjects(html);
    const links = extractLinks(html, url);
    const images = extractImages(html, url);

    const combinedText = [title, description, ...jsonLd.map((x) => JSON.stringify(x))].join(' ');
    const areaName = scoreAreaNameFromText(combinedText);
    const entityType = guessEntityType(jsonLd, url);
    const docs = links.filter((link) => /\.pdf(\?|$)/i.test(link));
    const videos = unique([
        ogVideo ? toAbsolute(url, ogVideo) : null,
        ...links.filter((link) => /\.(mp4|mov|webm)(\?|$)/i.test(link)),
    ]);

    const imagePool = unique([
        ogImage ? toAbsolute(url, ogImage) : null,
        ...images,
    ]).filter((entry) => !!entry && !/logo|icon|sprite|favicon/i.test(entry));

    const project = {
        name: normalizeName(title || matchMeta(html, 'og:title', 'property') || ''),
        description: description || '',
        image: imagePool[0] || '',
        gallery: imagePool.slice(0, 24),
        factsheetPdf: docs.find((d) => /fact|brochure|hoja|flyer|deck/i.test(d)) || docs[0] || '',
        floorplansPdf: docs.find((d) => /floor|plan|planos/i.test(d)) || '',
        videoUrl: videos[0] || '',
        areaName,
    };

    const area = {
        name: normalizeName(title || ''),
        description: description || '',
        image: imagePool[0] || '',
        bannerImage: imagePool[1] || imagePool[0] || '',
        gallery: imagePool.slice(0, 24),
    };

    const personName =
        normalizeName(title) ||
        jsonLd.find((x) => String(x?.['@type'] || '').toLowerCase().includes('person'))?.name ||
        '';
    const [firstName = '', ...rest] = personName.split(/\s+/);
    const agent = {
        firstName,
        lastName: rest.join(' '),
        role: '',
        photo: imagePool[0] || '',
        email: links.find((link) => link.startsWith('mailto:'))?.replace(/^mailto:/, '') || '',
        phone: links.find((link) => link.startsWith('tel:'))?.replace(/^tel:/, '') || '',
    };

    return {
        entityType,
        title,
        description,
        sourceUrl: url,
        project,
        area,
        agent,
        links: links.slice(0, 80),
        images: imagePool.slice(0, 80),
        reasons: [
            !project.name ? 'No reliable title found on source page.' : '',
            imagePool.length === 0 ? 'No usable image URLs found on source page.' : '',
            docs.length === 0 ? 'No PDF documents found on source page.' : '',
        ].filter(Boolean),
    };
}

export default async function handler(req, res) {
    const target = String(req.query?.url || '').trim();
    if (!target) {
        res.status(400).json({ok: false, error: 'Missing query parameter: url'});
        return;
    }

    let parsed;
    try {
        parsed = new URL(target);
    } catch {
        res.status(400).json({ok: false, error: 'Invalid URL.'});
        return;
    }

    if (!['http:', 'https:'].includes(parsed.protocol)) {
        res.status(400).json({ok: false, error: 'Only http/https URLs are allowed.'});
        return;
    }

    try {
        const response = await fetch(parsed.toString(), {
            headers: {
                'User-Agent': USER_AGENT,
                Accept: 'text/html,application/xhtml+xml',
            },
        });

        if (!response.ok) {
            res.status(502).json({
                ok: false,
                error: `Failed to fetch source page: ${response.status} ${response.statusText}`
            });
            return;
        }

        const html = await response.text();
        const data = extractStructuredData(parsed.toString(), html);
        res.status(200).json({ok: true, data});
    } catch (error) {
        res.status(500).json({ok: false, error: error?.message || 'Unknown extraction error.'});
    }
}

