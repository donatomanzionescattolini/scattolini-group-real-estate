/**
 * Generates src/data/media-manifest.ts from the actual contents of the
 * pagina-mama S3 bucket, so the site only ever references media that truly
 * exists (and skips broken/placeholder files below the quality thresholds).
 *
 * Usage:  node scripts/generate-media-manifest.mjs
 *
 * Credentials: uses AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY env vars, or
 * falls back to the first profile in ~/.aws/credentials.
 */
import {createHash, createHmac} from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const BUCKET = 'pagina-mama';
const REGION = 'us-east-1';
const HOST = `${BUCKET}.s3.amazonaws.com`;

// Quality thresholds — files smaller than this are treated as broken/placeholder.
const MIN_IMAGE_BYTES = 5 * 1024;
const MIN_THUMB_BYTES = 5 * 1024;
const MIN_PDF_BYTES = 1024;
const MIN_VIDEO_BYTES = 1024 * 1024;

const IMAGE_EXT = /\.(jpe?g|png|webp)$/i;

function loadCredentials() {
    if (process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY) {
        return {keyId: process.env.AWS_ACCESS_KEY_ID, secret: process.env.AWS_SECRET_ACCESS_KEY};
    }
    const file = path.join(os.homedir(), '.aws', 'credentials');
    const ini = fs.readFileSync(file, 'utf8');
    const keyId = ini.match(/aws_access_key_id\s*=\s*(\S+)/)?.[1];
    const secret = ini.match(/aws_secret_access_key\s*=\s*(\S+)/)?.[1];
    if (!keyId || !secret) throw new Error('No AWS credentials found');
    return {keyId, secret};
}

const sha256 = (data) => createHash('sha256').update(data).digest('hex');
const hmac = (key, data) => createHmac('sha256', key).update(data).digest();

/** Minimal SigV4-signed ListObjectsV2 request (avoids adding the AWS SDK as a dependency). */
async function listPage(creds, continuationToken) {
    const params = new URLSearchParams({'list-type': '2', prefix: 'assets2/'});
    if (continuationToken) params.set('continuation-token', continuationToken);
    params.sort();
    const query = params.toString().replace(/\+/g, '%20');

    const now = new Date();
    const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
    const dateStamp = amzDate.slice(0, 8);
    const payloadHash = sha256('');
    const canonicalHeaders = `host:${HOST}\nx-amz-content-sha256:${payloadHash}\nx-amz-date:${amzDate}\n`;
    const signedHeaders = 'host;x-amz-content-sha256;x-amz-date';
    const canonicalRequest = `GET\n/\n${query}\n${canonicalHeaders}\n${signedHeaders}\n${payloadHash}`;
    const scope = `${dateStamp}/${REGION}/s3/aws4_request`;
    const stringToSign = `AWS4-HMAC-SHA256\n${amzDate}\n${scope}\n${sha256(canonicalRequest)}`;
    const kSigning = hmac(hmac(hmac(hmac(`AWS4${creds.secret}`, dateStamp), REGION), 's3'), 'aws4_request');
    const signature = createHmac('sha256', kSigning).update(stringToSign).digest('hex');

    const res = await fetch(`https://${HOST}/?${query}`, {
        headers: {
            'x-amz-date': amzDate,
            'x-amz-content-sha256': payloadHash,
            Authorization: `AWS4-HMAC-SHA256 Credential=${creds.keyId}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
        },
    });
    if (!res.ok) throw new Error(`S3 list failed: ${res.status} ${await res.text()}`);
    return res.text();
}

async function listBucket() {
    const creds = loadCredentials();
    const objects = new Map(); // key -> size
    let token;
    do {
        const xml = await listPage(creds, token);
        for (const m of xml.matchAll(/<Contents><Key>([\s\S]*?)<\/Key>.*?<Size>(\d+)<\/Size>/g)) {
            const key = m[1].replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'");
            objects.set(key, Number(m[2]));
        }
        token = xml.includes('<IsTruncated>true</IsTruncated>')
            ? xml.match(/<NextContinuationToken>([\s\S]*?)<\/NextContinuationToken>/)?.[1]
            : undefined;
    } while (token);
    return objects;
}

/** Natural sort for "image (N).jpg" style names. */
function galleryOrder(a, b) {
    const na = Number(a.match(/\((\d+)\)/)?.[1] ?? Number.MAX_SAFE_INTEGER);
    const nb = Number(b.match(/\((\d+)\)/)?.[1] ?? Number.MAX_SAFE_INTEGER);
    return na - nb || a.localeCompare(b);
}

function pickByExtension(files, base, extensions, minBytes) {
    for (const ext of extensions) {
        const hit = files.find((f) => f.name.toLowerCase() === `${base}.${ext}` && f.size >= minBytes);
        if (hit) return hit.name;
    }
    return undefined;
}

function buildManifest(objects) {
    const desarrollos = new Map();
    const areas = new Map();

    for (const [key, size] of objects) {
        if (size === 0 || key.endsWith('/')) continue;
        let m = key.match(/^assets2\/desarrollos\/([^/]+)\/(.+)$/);
        if (m) {
            const [, dir, rest] = m;
            if (!desarrollos.has(dir)) desarrollos.set(dir, []);
            desarrollos.get(dir).push({rest, size});
            continue;
        }
        m = key.match(/^assets2\/areas\/([^/]+)\/(.+)$/);
        if (m) {
            const [, dir, rest] = m;
            if (!areas.has(dir)) areas.set(dir, []);
            areas.get(dir).push({rest, size});
        }
    }

    const desarrolloMedia = {};
    for (const [dir, files] of [...desarrollos.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
        const root = files.filter((f) => !f.rest.includes('/')).map((f) => ({name: f.rest, size: f.size}));
        const galleryFiles = files
            .filter((f) => f.rest.startsWith('image-gallery/') && !f.rest.slice('image-gallery/'.length).includes('/'))
            .map((f) => ({name: f.rest.slice('image-gallery/'.length), size: f.size}));
        const pdfFiles = files
            .filter((f) => f.rest.startsWith('pdfs/') && f.rest.toLowerCase().endsWith('.pdf') && f.size >= MIN_PDF_BYTES)
            .map((f) => ({name: f.rest.slice('pdfs/'.length), size: f.size}));

        const gallery = galleryFiles
            .filter((f) => IMAGE_EXT.test(f.name) && f.size >= MIN_IMAGE_BYTES)
            .map((f) => f.name)
            .sort(galleryOrder);

        const banner = pickByExtension(root, 'banner', ['webp', 'jpg', 'jpeg', 'png'], MIN_IMAGE_BYTES);
        const thumbnail = pickByExtension(root, 'thumbnail', ['webp', 'jpg', 'jpeg', 'png'], MIN_THUMB_BYTES);

        const pdfByName = (want) => pdfFiles.find((f) => f.name.toLowerCase() === want)?.name;
        const factsheetPdf = pdfByName('hoja.pdf') ?? pdfByName('brochure.pdf') ?? pdfByName('ficha.pdf');
        const floorplansPdf = pdfByName('planos.pdf') ?? pdfByName('floorplans.pdf');

        const video = root.find((f) => f.name.toLowerCase() === 'video.mp4' && f.size >= MIN_VIDEO_BYTES)?.name
            ?? root.find((f) => f.name.toLowerCase().endsWith('.mp4') && f.size >= MIN_VIDEO_BYTES)?.name;

        const entry = {};
        if (banner) entry.banner = banner;
        if (thumbnail) entry.thumbnail = thumbnail;
        if (gallery.length) entry.gallery = gallery;
        if (factsheetPdf) entry.factsheetPdf = factsheetPdf;
        if (floorplansPdf) entry.floorplansPdf = floorplansPdf;
        if (video) entry.video = video;
        if (Object.keys(entry).length) desarrolloMedia[dir] = entry;
    }

    const areaMedia = {};
    for (const [dir, files] of [...areas.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
        const root = files.filter((f) => !f.rest.includes('/')).map((f) => ({name: f.rest, size: f.size}));
        const banner = pickByExtension(root, 'banner', ['webp', 'jpg', 'jpeg', 'png'], MIN_IMAGE_BYTES);
        const thumbnail = pickByExtension(root, 'thumbnail', ['webp', 'jpg', 'jpeg', 'png'], MIN_THUMB_BYTES);
        const carousel = root
            .filter((f) => /^carousel-\d+\./i.test(f.name) && IMAGE_EXT.test(f.name) && f.size >= MIN_IMAGE_BYTES)
            .map((f) => f.name)
            .sort((a, b) => Number(a.match(/-(\d+)\./)[1]) - Number(b.match(/-(\d+)\./)[1]));
        const projectThumbs = {};
        for (const f of root) {
            if (/^(banner|thumbnail|carousel-\d+|firstImage)\./i.test(f.name)) continue;
            if (!IMAGE_EXT.test(f.name) || f.size < MIN_THUMB_BYTES) continue;
            projectThumbs[f.name.replace(/\.[^.]+$/, '')] = f.name;
        }

        const entry = {};
        if (banner) entry.banner = banner;
        if (thumbnail) entry.thumbnail = thumbnail;
        if (carousel.length) entry.carousel = carousel;
        if (Object.keys(projectThumbs).length) entry.projectThumbs = projectThumbs;
        if (Object.keys(entry).length) areaMedia[dir] = entry;
    }

    return {desarrolloMedia, areaMedia};
}

// Hosted media migrations must not depend on the suspended AWS account at build time.
if (process.env.VITE_MEDIA_BASE_URL && !process.env.VITE_MEDIA_BASE_URL.startsWith('https://pagina-mama.s3.amazonaws.com')) {
    console.log('media-manifest: using committed inventory for the configured media host.');
    process.exit(0);
}

const objects = await listBucket().catch((err) => {
    // Fail-soft when run as `prebuild`: keep the committed manifest if the
    // bucket can't be listed (no credentials, offline CI, …).
    if (process.argv.includes('--soft')) {
        console.warn(`media-manifest: skipped regeneration (${err.message}) — using committed manifest.`);
        process.exit(0);
    }
    throw err;
});
console.log(`Listed ${objects.size} objects from s3://${BUCKET}/assets2/`);
const {desarrolloMedia, areaMedia} = buildManifest(objects);

const out = `// AUTO-GENERATED by scripts/generate-media-manifest.mjs — do not edit by hand.
// Every file listed here was verified to exist on S3 (with minimum size
// thresholds that filter out broken/placeholder uploads).

export interface DesarrolloMediaEntry {
  banner?: string;
  thumbnail?: string;
  gallery?: string[];
  factsheetPdf?: string;
  floorplansPdf?: string;
  video?: string;
}

export interface AreaMediaEntry {
  banner?: string;
  thumbnail?: string;
  carousel?: string[];
  projectThumbs?: Record<string, string>;
}

/** File names available per assets2/desarrollos/{key}/ folder. */
export const desarrolloMedia: Record<string, DesarrolloMediaEntry> = ${JSON.stringify(desarrolloMedia, null, 2)};

/** File names available per assets2/areas/{key}/ folder. */
export const areaMedia: Record<string, AreaMediaEntry> = ${JSON.stringify(areaMedia, null, 2)};
`;

const target = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'data', 'media-manifest.ts');
fs.writeFileSync(target, out, 'utf8');
console.log(`Wrote ${target} (${Object.keys(desarrolloMedia).length} desarrollos, ${Object.keys(areaMedia).length} areas)`);
