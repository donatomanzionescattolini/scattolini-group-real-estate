/* eslint-env node */
/**
 * upload-3000-waterside.mjs
 * --------------------------------------------------------------------------
 * Uploads 3000 Waterside media from the attached local folders to S3.
 *
 * Default source folders:
 *   C:\Users\donat\Downloads\Brochure
 *   C:\Users\donat\Downloads\Fact Sheet
 *   C:\Users\donat\Downloads\Amenities Floorplans
 *   C:\Users\donat\Downloads\Renderings
 *   C:\Users\donat\Downloads\Units Floorplans
 *
 * Usage:
 *   node scripts/upload-3000-waterside.mjs
 *   node scripts/upload-3000-waterside.mjs --upload
 */
import {existsSync, readFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {homedir} from 'node:os';
import {HeadObjectCommand, PutObjectCommand, S3Client} from '@aws-sdk/client-s3';
import sharp from 'sharp';

const __dir = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dir, '..');

function loadDotEnv(path) {
    if (!existsSync(path)) return;
    for (const line of readFileSync(path, 'utf-8').split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        const eqIdx = trimmed.indexOf('=');
        if (eqIdx === -1) continue;
        const key = trimmed.slice(0, eqIdx).trim();
        const val = trimmed.slice(eqIdx + 1).trim().replace(/^['"]|['"]$/g, '');
        if (!process.env[key]) process.env[key] = val;
    }
}

loadDotEnv(resolve(root, '.env.local'));
loadDotEnv(resolve(root, '.env'));

const args = process.argv.slice(2);
const DRY_RUN = !args.includes('--upload');

const REGION = process.env.AWS_REGION || process.env.VITE_AWS_REGION || 'us-east-1';
const BUCKET = process.env.S3_BUCKET || process.env.VITE_S3_BUCKET || 'pagina-mama';

const PROJECT_ID = '3000-waterside';
const AREA_ID = 'ft-lauderdale';
const PREFIX = `assets2/desarrollos/${PROJECT_ID}`;
const GALLERY_PREFIX = `${PREFIX}/image-gallery`;
const PDF_PREFIX = `${PREFIX}/pdfs`;
const THUMB_KEYS = [
    `assets2/areas/${AREA_ID}/${PROJECT_ID}.webp`,
    `assets/areas/${AREA_ID}/${PROJECT_ID}.webp`,
];

const SOURCE_DIRS = {
    brochure: process.env.BROCHURE_DIR || join(homedir(), 'Downloads', 'Brochure'),
    factsheet: process.env.FACTSHEET_DIR || join(homedir(), 'Downloads', 'Fact Sheet'),
    amenities: process.env.AMENITIES_FLOORPLANS_DIR || join(homedir(), 'Downloads', 'Amenities Floorplans'),
    renderings: process.env.RENDERINGS_DIR || join(homedir(), 'Downloads', 'Renderings'),
    units: process.env.UNITS_FLOORPLANS_DIR || join(homedir(), 'Downloads', 'Units Floorplans'),
};

const BANNER_SRC = ['Building Exterior/V6-final.jpg', 'Building Exterior/V1-final.jpg', 'Building Exterior/V5 day-final.jpg'];
const THUMB_SRC = ['Building Exterior/V1-final.jpg', 'Building Exterior/V6-final.jpg'];
const GALLERY_SRCS = [
    'Building Exterior/V1-final.jpg',
    'Building Exterior/V2-final.jpg',
    'Building Exterior/V3-final.jpg',
    'Building Exterior/V4-final.jpg',
    'Building Exterior/V5 day-final.jpg',
    'Building Exterior/V5 night-final.jpg',
    'Building Exterior/V6-final.jpg',
    'Building Exterior/V7-final.jpg',
    'Building Exterior/V8-final.jpg',
    'Building Exterior/V9-final.jpg',
    'Building Exterior/V10-final.jpg',
    'Amenities/Billiards.jpg',
    'Amenities/Fitness.jpg',
    'Amenities/Lobby01.jpg',
    'Amenities/Lobby02.jpg',
    'Amenities/Party Room.jpg',
    'Amenities/Restaurant.jpg',
    'Amenities/Rooftop.jpg',
    'Amenities/Spa Lounge.jpg',
    'Amenities/Treatment.jpg',
    'Units/UNIT 1210 copy.jpg',
    'Units/UNIT 1401 copy.jpg',
    'Units/UNIT 1403 copy.jpg',
    'Units/UNIT 1407 copy.jpg',
    'Units/UNIT 1606 copy.jpg',
    'Units/UNIT 1701.jpg',
    'Units/UNIT 1702 BR.jpg',
    'Units/UNIT 1702 KITCHEN.jpg',
    'Units/UNIT 1702.jpg',
    'Units/UNIT 306 copy.jpg',
    'Units/UNIT 901 copy.jpg',
];

const PDF_SRCS = {
    hoja: [
        ['factsheet', '3000 Waterside - Factsheet.pdf'],
    ],
    planos: [
        ['units', '3000 Waterside - Floorplans 201_204_01_06.pdf'],
    ],
    brochure: [
        ['brochure', '3000 Waterside Brochure_FLIPBOOK.pdf'],
    ],
    amenity_floorplans_fitness_billiard_yoga: [
        ['amenities', '3000 Waterside - Floorplans Fitness Room_Billiar Room_Yoga Studio.pdf'],
    ],
    amenity_floorplans_guest_suites: [
        ['amenities', '3000 Waterside - Floorplans Guest Suites.pdf'],
    ],
    amenity_floorplans_lobby_reception_lounge: [
        ['amenities', '3000 Waterside - Floorplans Lobby_Reception_Lounge.pdf'],
    ],
    amenity_floorplans_restaurant_party_room: [
        ['amenities', '3000 Waterside - Floorplans Restaurant_Party Room.pdf'],
    ],
    amenity_floorplans_roof_deck: [
        ['amenities', '3000 Waterside - Floorplans Roof Deck.pdf'],
    ],
    amenity_floorplans_spa_lounge: [
        ['amenities', '3000 Waterside - Floorplans Spa Lounge.pdf'],
    ],
    unit_floorplans_1501_1504: [
        ['units', '3000 Waterside - Floorplans 1501_1504.pdf'],
    ],
    unit_floorplans_1502_1503: [
        ['units', '3000 Waterside - Floorplans 1502_1503.pdf'],
    ],
    unit_floorplans_1601_1604: [
        ['units', '3000 Waterside - Floorplans 1601_1604.pdf'],
    ],
    unit_floorplans_1602_1603_1702_1703_1802_1803: [
        ['units', '3000 Waterside - Floorplans 1602_1603_1702_1703_1802_1803.pdf'],
    ],
    unit_floorplans_1701_1801_1704_1804: [
        ['units', '3000 Waterside - Floorplans 1701_1801_1704_1804.pdf'],
    ],
    unit_floorplans_201_204_01_06: [
        ['units', '3000 Waterside - Floorplans 201_204_01_06.pdf'],
    ],
    unit_floorplans_202_203: [
        ['units', '3000 Waterside - Floorplans 202_203.pdf'],
    ],
    unit_floorplans_205_07_508_10: [
        ['units', '3000 Waterside - Floorplans 205_07_508_10.pdf'],
    ],
};

function parseIni(text) {
    const out = {};
    let section = null;
    for (const rawLine of text.split(/\r?\n/)) {
        const line = rawLine.trim();
        if (!line || line.startsWith('#') || line.startsWith(';')) continue;
        const sec = line.match(/^\[(.+)]$/);
        if (sec) {
            section = sec[1].trim();
            out[section] = out[section] || {};
            continue;
        }
        const eqIdx = line.indexOf('=');
        if (!section || eqIdx === -1) continue;
        out[section][line.slice(0, eqIdx).trim()] = line.slice(eqIdx + 1).trim();
    }
    return out;
}

function loadAwsCredentials() {
    const envAccess = process.env.AWS_ACCESS_KEY_ID || process.env.VITE_AWS_ACCESS_KEY_ID || '';
    const envSecret = process.env.AWS_SECRET_ACCESS_KEY || process.env.VITE_AWS_SECRET_ACCESS_KEY || '';
    const envSession = process.env.AWS_SESSION_TOKEN || process.env.VITE_AWS_SESSION_TOKEN || undefined;
    if (envAccess && envSecret) {
        return {
            credentials: {
                accessKeyId: envAccess,
                secretAccessKey: envSecret, ...(envSession ? {sessionToken: envSession} : {})
            }
        };
    }

    const credPath = join(homedir(), '.aws', 'credentials');
    if (!existsSync(credPath)) return {credentials: null};

    const ini = parseIni(readFileSync(credPath, 'utf-8'));
    const candidates = [process.env.AWS_PROFILE, 'default', ...Object.keys(ini)].filter(Boolean);
    for (const profile of candidates) {
        const section = ini[profile];
        if (!section?.aws_access_key_id || !section?.aws_secret_access_key) continue;
        return {
            credentials: {
                accessKeyId: section.aws_access_key_id,
                secretAccessKey: section.aws_secret_access_key,
                ...(section.aws_session_token ? {sessionToken: section.aws_session_token} : {}),
            },
        };
    }

    return {credentials: null};
}

const aws = loadAwsCredentials();
if (!DRY_RUN && !aws.credentials) {
    console.error('Missing AWS credentials in env or ~/.aws/credentials.');
    process.exit(1);
}

const s3 = DRY_RUN ? null : new S3Client({region: REGION, credentials: aws.credentials});

function resolveInDir(dirKey, relPath) {
    const abs = join(SOURCE_DIRS[dirKey], relPath);
    return existsSync(abs) ? abs : null;
}

function resolveFirstExisting(candidates) {
    for (const [dirKey, relPath] of candidates) {
        const local = resolveInDir(dirKey, relPath);
        if (local) return {relPath, file: local};
    }
    return null;
}

async function upload(buffer, key, contentType) {
    if (DRY_RUN) return;
    await s3.send(new PutObjectCommand({Bucket: BUCKET, Key: key, Body: buffer, ContentType: contentType}));
}

async function headKey(key) {
    const r = await s3.send(new HeadObjectCommand({Bucket: BUCKET, Key: key}));
    return {key, size: r.ContentLength || 0, type: r.ContentType || ''};
}

async function optimizeJpeg(absPath, maxWidth) {
    return sharp(absPath).rotate().resize({width: maxWidth, withoutEnlargement: true}).jpeg({
        quality: 82,
        mozjpeg: true
    }).toBuffer();
}

async function optimizeWebp(absPath, width, height) {
    return sharp(absPath).rotate().resize({
        width,
        height,
        fit: 'cover',
        position: 'attention',
        withoutEnlargement: true
    }).webp({quality: 80}).toBuffer();
}

async function uploadThumbnail(uploaded, skipped) {
    const thumb = resolveFirstExisting(THUMB_SRC.map((relPath) => ['renderings', relPath]));
    if (!thumb) {
        skipped.push('Thumbnail source missing');
        return;
    }
    const buf = await optimizeWebp(thumb.file, 1200, 900);
    for (const key of THUMB_KEYS) {
        await upload(buf, key, 'image/webp');
        uploaded.push(key);
    }
}

async function uploadBanner(uploaded, skipped) {
    const banner = resolveFirstExisting(BANNER_SRC.map((relPath) => ['renderings', relPath]));
    if (!banner) {
        skipped.push('Banner source missing');
        return;
    }
    const buf = await optimizeJpeg(banner.file, 2560);
    await upload(buf, `${PREFIX}/banner.jpg`, 'image/jpeg');
    uploaded.push(`${PREFIX}/banner.jpg`);
}

async function uploadGallery(uploaded, skipped) {
    let i = 1;
    for (const rel of GALLERY_SRCS) {
        const match = resolveFirstExisting([['renderings', rel]]);
        if (!match) {
            skipped.push(`Missing gallery source: ${rel}`);
            continue;
        }
        const ext = rel.toLowerCase().endsWith('.png') ? 'png' : 'jpg';
        const key = `${GALLERY_PREFIX}/image (${i}).jpg`;
        const buf = ext === 'png'
            ? await sharp(match.file).rotate().resize({width: 2400, withoutEnlargement: true}).jpeg({
                quality: 82,
                mozjpeg: true
            }).toBuffer()
            : await optimizeJpeg(match.file, 2400);
        await upload(buf, key, 'image/jpeg');
        uploaded.push(key);
        i += 1;
    }
}

async function uploadPdfs(uploaded, skipped) {
    for (const [name, candidates] of Object.entries(PDF_SRCS)) {
        const match = resolveFirstExisting(candidates);
        if (!match) {
            skipped.push(`Missing PDF source (${name})`);
            continue;
        }
        const key = `${PDF_PREFIX}/${name}.pdf`;
        await upload(readFileSync(match.file), key, 'application/pdf');
        uploaded.push(key);
    }
}

async function main() {
    console.log(`Mode   : ${DRY_RUN ? 'DRY-RUN (no upload)' : 'UPLOAD'}`);
    console.log(`Source : ${SOURCE_DIRS.renderings}`);
    console.log(`Target : s3://${BUCKET}/${PREFIX}\n`);

    const uploaded = [];
    const skipped = [];

    await uploadThumbnail(uploaded, skipped);
    await uploadBanner(uploaded, skipped);
    await uploadGallery(uploaded, skipped);
    await uploadPdfs(uploaded, skipped);

    console.log('Uploaded:');
    for (const key of uploaded) console.log(` - ${key}`);

    if (skipped.length) {
        console.log('\nSkipped:');
        for (const s of skipped) console.log(` - ${s}`);
    }

    if (!DRY_RUN && uploaded.length) {
        console.log('\nHead verification:');
        for (const key of uploaded) {
            const meta = await headKey(key);
            console.log(` - ${meta.key} | ${meta.size} bytes | ${meta.type}`);
        }
    }
}

await main().catch((err) => {
    console.error(err?.message || err);
    process.exit(1);
});


