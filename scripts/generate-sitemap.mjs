import {readFileSync, writeFileSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SITE_URL = 'https://www.scattolinigroup.com';
const OUTPUT_PATH = resolve(root, 'public', 'sitemap.xml');

const STATIC_PATHS = ['/', '/projects', '/areas', '/blog', '/team', '/contact', '/privacy'];

function read(relativePath) {
    return readFileSync(resolve(root, relativePath), 'utf-8');
}

function extractArrayBody(source, declaration) {
    const markerIndex = source.indexOf(declaration);
    if (markerIndex < 0) {
        throw new Error(`Could not find ${declaration}`);
    }

    const arrayStart = source.indexOf('[', markerIndex);
    const arrayEnd = source.indexOf('\n];', arrayStart);
    if (arrayStart < 0 || arrayEnd < 0) {
        throw new Error(`Could not parse array declared by ${declaration}`);
    }

    return source.slice(arrayStart + 1, arrayEnd);
}

function extractIds(source, declaration) {
    const body = extractArrayBody(source, declaration);
    return [...body.matchAll(/\bid:\s*(['"])([^'"]+)\1/g)].map((match) => match[2]);
}

function unique(values, label) {
    const seen = new Set();
    const duplicates = new Set();

    for (const value of values) {
        if (seen.has(value)) duplicates.add(value);
        seen.add(value);
    }

    if (duplicates.size > 0) {
        throw new Error(`Duplicate ${label} ids: ${[...duplicates].join(', ')}`);
    }

    return [...seen];
}

function encodePath(kind, id) {
    return `/${kind}/${encodeURIComponent(id)}`;
}

function urlEntry(path) {
    const url = path === '/' ? `${SITE_URL}/` : `${SITE_URL}${path}`;
    return `    <url>\n        <loc>${url}</loc>\n    </url>`;
}

function buildInventory() {
    const areasSource = read('src/data/areas.ts');
    const projectsSource = read('src/data/projects.ts');
    const blogSource = read('src/data/blog.ts');
    const generatedPosts = JSON.parse(read('src/data/generated-posts.json'));

    const areaIds = unique(extractIds(areasSource, 'export const areas: Area[] = ['), 'area');
    const projectIds = unique(extractIds(projectsSource, 'const projectSeeds: ProjectSeed[] = ['), 'project');
    const seedPostIds = extractIds(blogSource, 'const seedPosts: BlogPost[] = [');
    const generatedPostIds = generatedPosts.map((post) => post.id).filter(Boolean);
    const blogIds = unique([...seedPostIds, ...generatedPostIds], 'blog post');

    return {areaIds, projectIds, blogIds};
}

function buildSitemap({areaIds, projectIds, blogIds}) {
    const paths = [
        ...STATIC_PATHS,
        ...areaIds.map((id) => encodePath('areas', id)),
        ...projectIds.map((id) => encodePath('projects', id)),
        ...blogIds.map((id) => encodePath('blog', id)),
    ];

    const entries = paths.map(urlEntry).join('\n');
    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`;
}

function normalize(value) {
    return value.replace(/\r\n/g, '\n').trim();
}

const inventory = buildInventory();
const sitemap = buildSitemap(inventory);
const checkOnly = process.argv.includes('--check');

if (checkOnly) {
    const existing = readFileSync(OUTPUT_PATH, 'utf-8');
    if (normalize(existing) !== normalize(sitemap)) {
        console.error('SEO inventory drift detected: public/sitemap.xml is not generated from the current content inventory.');
        console.error('Run `npm run seo:sitemap` and commit the updated sitemap.');
        process.exit(1);
    }
} else {
    writeFileSync(OUTPUT_PATH, sitemap, 'utf-8');
}

console.log(
    `SEO inventory: ${inventory.areaIds.length} areas, ${inventory.projectIds.length} projects, ${inventory.blogIds.length} blog posts, ` +
    `${STATIC_PATHS.length} static pages.`,
);
