/* eslint-env node */
/**
 * upload-bungalow-east.mjs
 * --------------------------------------------------------------------------
 * Uploads Bungalow East broker-package media from the attached local folder to
 * S3 using the same project/area conventions as the rest of the repo:
 *
 *   assets2/desarrollos/bungalow-east/banner.jpg
 *   assets2/desarrollos/bungalow-east/image-gallery/image (N).jpg
 *   assets2/desarrollos/bungalow-east/pdfs/*.pdf
 *   assets2/desarrollos/bungalow-east/logos/*.png
 *   assets2/areas/ft-lauderdale/bungalow-east.webp
 *
 * Usage:
 *   node scripts/upload-bungalow-east.mjs --dry-run
 *   node scripts/upload-bungalow-east.mjs --upload
 *   SOURCE_DIR="C:\\Users\\donat\\Downloads\\BungalowEast-Broker-1782497346339" node scripts/upload-bungalow-east.mjs --upload
 */
import {existsSync, mkdirSync, readFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {homedir} from 'node:os';
import {execFileSync} from 'node:child_process';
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

const PROJECT_ID = 'bungalow-east';
const AREA_ID = 'ft-lauderdale';
const PREFIX = `assets2/desarrollos/${PROJECT_ID}`;
const GALLERY_PREFIX = `${PREFIX}/image-gallery`;
const PDF_PREFIX = `${PREFIX}/pdfs`;
const LOGO_PREFIX = `${PREFIX}/logos`;
const THUMB_KEYS = [
    `assets2/areas/${AREA_ID}/${PROJECT_ID}.webp`,
    `assets/areas/${AREA_ID}/${PROJECT_ID}.webp`,
];

const SOURCE_DIR = (() => {
    const candidates = [
        process.env.SOURCE_DIR,
        join(homedir(), 'Downloads', 'BungalowEast-Broker-1782497346339'),
        resolve(root, 'BungalowEast-Broker-1782497346339'),
    ].filter(Boolean);
    return candidates.find((p) => existsSync(p)) || candidates.at(-1);
})();

const SOURCE_ZIP = process.env.SOURCE_ZIP || '';

const BANNER_SRC = 'Renders - Exterior/BungalowEast_hero_Legal.jpg';
const THUMB_SRC = 'Renders - Exterior/BungalowEast_hero_Legal.jpg';
const GALLERY_SRCS = [
    'Renders - Exterior/BungalowEast_hero_Legal.jpg',
    'Renders - Exterior/BungalowEast_porte cochere_Legal.jpg',
    'Renders - Amenities/BungalowEast_pool_Legal.jpg',
    'Renders - Amenities/Bungalow East_Lobby_Legal.jpg',
    'Renders - Amenities/Bungalow East_Gym_Legal.jpg',
    'Renders - Amenities/Bungalow East_Owners Lounge_Legal.jpg',
    'Renders - Amenities/Bungalow East_Rooftop_Legal.jpg',
    'Renders - Residences/Kitchen_Rev01.jpg',
    'Renders - Residences/Living Room_112024_Legal.jpg',
    'Renders - Residences/Primary Bedroom_112024_Legal.jpg',
    'Renders - Residences/Bungalow East_Balcony_Legal.jpg',
    'Renders - Amenities/Bungalow East_Fire Pit_Legal.jpg',
    'Renders - Amenities/Bungalow East_Steam Room_Legal.jpg',
    'Renders - Amenities/Bungalow East_Treatment Room_Legal.jpg',
];

const LOGO_SRCS = [
    'Logos/TypographicLogo_Black.png',
    'Logos/TypographicLogo_EmpireBlue.png',
    'Logos/TypographicLogo_NauticalBlue.png',
    'Logos/TypographicLogo_SkyBlue.png',
    'Logos/TypographicLogo_Skyblue_Gold.png',
    'Logos/TypographicLogo_White.png',
];

const PDF_SRCS = {
    hoja: ['Fact Sheet/Bungalow East_Fact Sheet_unbranded.pdf'],
    planos: ['Floorplans - Dimensions/Residence A_4BD_Bungalow East unbranded.pdf'],
    'planos-b': ['Floorplans - Dimensions/Residence B_3BD_Bungalow East  unbranded.pdf'],
    'planos-c': ['Floorplans - Dimensions/Residence C_3BD_Bungalow East  unbranded.pdf'],
    'planos-d': ['Floorplans - Dimensions/Residence D_4BD_Bungalow East  unbranded.pdf'],
    'planos-no-dim-a': ['Floorplans - No Dimensions/Residence A_4BD_Bungalow East_no dim unbranded.pdf'],
    'planos-no-dim-b': ['Floorplans - No Dimensions/Residence B_3BD_Bungalow East_no dim unbranded.pdf'],
    'planos-no-dim-c': ['Floorplans - No Dimensions/Residence C_3BD_Bungalow East_no dim  unbranded.pdf'],
    'planos-no-dim-d': ['Floorplans - No Dimensions/Residence C_4BD_Bungalow East_no dim  unbranded.pdf'],
    presentation: ['Presentation/Bungalow East - Digital Presentation.pdf'],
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
            }, source: 'env-vars', profile: null
        };
    }

    const credPath = join(homedir(), '.aws', 'credentials');
    if (!existsSync(credPath)) return {credentials: null, source: 'none', profile: null};

    const ini = parseIni(readFileSync(credPath, 'utf-8'));
    const candidates = [process.env.AWS_PROFILE, 'default', ...Object.keys(ini)].filter(Boolean);
    for (const profile of candidates) {
        const section = ini[profile];
        if (!section?.aws_access_key_id || !section?.aws_secret_access_key) continue;
        return {
            credentials: {
                accessKeyId: section.aws_access_key_id,
                secretAccessKey: section.aws_secret_access_key, ...(section.aws_session_token ? {sessionToken: section.aws_session_token} : {})
            }, source: 'shared-credentials-file', profile
        };
    }

    return {credentials: null, source: 'none', profile: null};
}

const aws = loadAwsCredentials();

if (!DRY_RUN && !aws.credentials) {
    console.error('Missing AWS credentials in env or ~/.aws/credentials. Aborting upload.');
    process.exit(1);
}

const s3 = DRY_RUN
    ? null
    : new S3Client({
        region: REGION,
        credentials: aws.credentials,
    });

function psQuote(str) {
    return `'${String(str).replaceAll("'", "''")}'`;
}

function extractFromZip(relPath) {
    if (!SOURCE_ZIP || !existsSync(SOURCE_ZIP)) {
        throw new Error(`Source file not found in extracted folder and zip is unavailable: ${relPath}`);
    }

    const target = resolve(root, '.tmp-bungalow-east-cache', relPath.replaceAll('\\', '/').replaceAll('/', '/'));
    if (existsSync(target)) return target;
    mkdirSync(dirname(target), {recursive: true});

    const ps = [
        'Add-Type -AssemblyName System.IO.Compression.FileSystem',
        `$zip = ${psQuote(SOURCE_ZIP)}`,
        `$entryPath = ${psQuote(relPath.replaceAll('\\', '/'))}`,
        `$target = ${psQuote(target)}`,
        '$z = [System.IO.Compression.ZipFile]::OpenRead($zip)',
        'try {',
        "  $entry = $z.Entries | Where-Object { $_.FullName -eq $entryPath -or $_.FullName.EndsWith('/' + $entryPath) } | Select-Object -First 1",
        '  if (-not $entry) { throw "Zip entry not found: $entryPath" }',
        '  $dir = Split-Path -Parent $target',
        '  if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }',
        '  [System.IO.Compression.ZipFileExtensions]::ExtractToFile($entry, $target, $true)',
        '} finally {',
        '  $z.Dispose()',
        '}',
    ].join('; ');

    execFileSync('powershell.exe', ['-NoProfile', '-Command', ps], {stdio: 'pipe'});
    return target;
}

function resolveSourceFile(relPath) {
    const local = SOURCE_DIR ? join(SOURCE_DIR, relPath) : null;
    if (local && existsSync(local)) return local;
    return extractFromZip(relPath);
}

function resolveFirstExisting(candidates) {
    for (const relPath of candidates) {
        try {
            const file = resolveSourceFile(relPath);
            if (file && existsSync(file)) return {relPath, file};
        } catch {
            // try next candidate
        }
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

async function uploadIfFound(sourceLabel, relPath, transform, key, contentType, uploaded, skipped) {
    try {
        const match = resolveFirstExisting([relPath]);
        if (!match) {
            skipped.push(`${sourceLabel} missing: ${relPath}`);
            return;
        }
        await upload(await transform(match.file), key, contentType);
        uploaded.push(key);
    } catch (err) {
        skipped.push(`${sourceLabel} failed (${relPath}): ${err?.message || err}`);
    }
}

async function uploadMany(sourceLabel, relPaths, transform, keyForIndex, contentType, uploaded, skipped) {
    let index = 1;
    for (const relPath of relPaths) {
        const key = keyForIndex(index, relPath);
        await uploadIfFound(sourceLabel, relPath, transform, key, contentType, uploaded, skipped);
        index += 1;
    }
}

async function uploadThumbnail(uploaded, skipped) {
    const thumbMatch = resolveFirstExisting([THUMB_SRC]);
    if (!thumbMatch) {
        skipped.push(`Thumbnail failed: missing source (${THUMB_SRC})`);
        return;
    }

    const buf = await optimizeWebp(thumbMatch.file, 1200, 900);
    for (const key of THUMB_KEYS) {
        await upload(buf, key, 'image/webp');
        uploaded.push(key);
    }
}

async function uploadBanner(uploaded, skipped) {
    const bannerMatch = resolveFirstExisting([BANNER_SRC]);
    if (!bannerMatch) {
        skipped.push(`Banner failed: missing source (${BANNER_SRC})`);
        return;
    }

    const buf = await optimizeJpeg(bannerMatch.file, 2560);
    await upload(buf, `${PREFIX}/banner.jpg`, 'image/jpeg');
    uploaded.push(`${PREFIX}/banner.jpg`);
}

async function uploadLogos(uploaded, skipped) {
    for (const rel of LOGO_SRCS) {
        const match = resolveFirstExisting([rel]);
        if (!match) {
            skipped.push(`Logo failed (${rel}): missing source`);
            continue;
        }

        const ext = rel.toLowerCase().endsWith('.png') ? 'png' : 'jpg';
        const buf = ext === 'png'
            ? await sharp(match.file).rotate().resize({width: 900, withoutEnlargement: true}).png().toBuffer()
            : await optimizeJpeg(match.file, 1200);
        const fileName = rel.split('/').pop().replaceAll(' ', '_');
        const key = `${LOGO_PREFIX}/${fileName}`;
        await upload(buf, key, ext === 'png' ? 'image/png' : 'image/jpeg');
        uploaded.push(key);
    }
}

async function uploadPdfs(uploaded, skipped) {
    for (const [name, candidates] of Object.entries(PDF_SRCS)) {
        const match = resolveFirstExisting(candidates);
        if (!match) {
            skipped.push(`PDF failed (${name}): no candidates found`);
            continue;
        }
        await upload(readFileSync(match.file), `${PDF_PREFIX}/${name}.pdf`, 'application/pdf');
        uploaded.push(`${PDF_PREFIX}/${name}.pdf`);
    }
}

async function main() {
    console.log(`Mode   : ${DRY_RUN ? 'DRY-RUN (no upload)' : 'UPLOAD'}`);
    console.log(`Source : ${SOURCE_DIR}`);
    console.log(`Target : s3://${BUCKET}/${PREFIX}\n`);

    const uploaded = [];
    const skipped = [];

    await uploadThumbnail(uploaded, skipped);
    await uploadBanner(uploaded, skipped);
    await uploadMany('Gallery', GALLERY_SRCS, (file) => optimizeJpeg(file, 2400), (index) => `${GALLERY_PREFIX}/image (${index}).jpg`, 'image/jpeg', uploaded, skipped);
    await uploadLogos(uploaded, skipped);
    await uploadPdfs(uploaded, skipped);

    console.log('Uploaded:');
    for (const key of uploaded) console.log(` - ${key}`);

    if (skipped.length) {
        console.log('\nSkipped:');
        for (const msg of skipped) console.log(` - ${msg}`);
    }

    if (!DRY_RUN && uploaded.length) {
        console.log('\nHead verification:');
        for (const key of uploaded) {
            try {
                const meta = await headKey(key);
                console.log(` - ${meta.key} | ${meta.size} bytes | ${meta.type}`);
            } catch (err) {
                console.log(` - ${key} | head failed: ${err?.message || err}`);
            }
        }
    }
}

await main().catch((err) => {
    console.error(err?.message || err);
    process.exit(1);
});

