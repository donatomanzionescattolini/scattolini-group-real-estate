/* eslint-env node */
/**
 * upload-ombelle.mjs
 * --------------------------------------------------------------------------
 * Uploads Ombelle broker-package media from the local folder to S3.
 *
 * Source default:
 *   C:\Users\donat\Downloads\2. Ombelle Fort Lauderdale Buyer Information
 *
 * Usage:
 *   node scripts/upload-ombelle.mjs
 *   node scripts/upload-ombelle.mjs --upload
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

const PROJECT_ID = 'ombelle';
const AREA_ID = 'ft-lauderdale';
const PREFIX = `assets2/desarrollos/${PROJECT_ID}`;
const GALLERY_PREFIX = `${PREFIX}/image-gallery`;
const PDF_PREFIX = `${PREFIX}/pdfs`;
const THUMB_KEYS = [
    `assets2/areas/${AREA_ID}/${PROJECT_ID}.webp`,
    `assets/areas/${AREA_ID}/${PROJECT_ID}.webp`,
];

const SOURCE_DIR = (() => {
    const candidates = [
        process.env.SOURCE_DIR,
        join(homedir(), 'Downloads', '2. Ombelle Fort Lauderdale Buyer Information'),
        resolve(root, '2. Ombelle Fort Lauderdale Buyer Information'),
    ].filter(Boolean);
    return candidates.find((p) => existsSync(p)) || candidates.at(-1);
})();

const SOURCE_ZIP = process.env.SOURCE_ZIP || '';

const BANNER_SRCS = [
    'Renderings/1.jpg',
    'Renderings/7. Ombelle Fort Lauderdale.jpg',
    'Renderings/2.jpg',
];

const THUMB_SRCS = [
    'Renderings/1.jpg',
    'Renderings/2.jpg',
    'Renderings/7. Ombelle Fort Lauderdale.jpg',
];

const GALLERY_SRCS = [
    'Renderings/1.jpg',
    'Renderings/2.jpg',
    'Renderings/3.jpg',
    'Renderings/4.jpg',
    'Renderings/5.png',
    'Renderings/6.jpg',
    'Renderings/7. Ombelle Fort Lauderdale.jpg',
    'Renderings/8. Ombelle Fort Lauderdale.jpg',
    'Renderings/9. Ombelle Fort Lauderdale.jpg',
    'Renderings/10.jpg',
    'Renderings/11.jpg',
    'Renderings/12.jpg',
    'Renderings/13.jpg',
    'Renderings/14.jpg',
    'Renderings/15.jpg',
    'Renderings/16.jpg',
    'Renderings/17.jpg',
    'Renderings/18.jpg',
    'Renderings/19.jpg',
    'Renderings/20.jpg',
    'Renderings/21.jpg',
    'Renderings/22.jpg',
    'Renderings/23.jpg',
    'Renderings/24.jpg',
    'Renderings/25.jpg',
    'Renderings/26.jpg',
    'Renderings/27.jpg',
];

const PDF_SRCS = {
    hoja: [
        'Fact Sheet/Ombelle English Unbranded Fact Sheet.pdf',
        'Fact Sheet/OMB_Fact Sheet_Spanish_Digital 1.pdf',
        'Rack Brochure/Ombelle Rack Brochure Unbranded.pdf',
    ],
    planos: [
        'Floor Plans/1 Bedroom.pdf',
        'Floor Plans/2 Bedrooms.pdf',
        'Floor Plans/3 Bedrooms.pdf',
        'Floor Plans/Studio Residences.pdf',
    ],
    brochure: [
        'Rack Brochure/Ombelle Rack Brochure Unbranded.pdf',
    ],
    pricing: [
        'Pricing/Pricing Ombelle - 6.1.26.pdf',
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

function psQuote(str) {
    return `'${String(str).replaceAll("'", "''")}'`;
}

function extractFromZip(relPath) {
    if (!SOURCE_ZIP || !existsSync(SOURCE_ZIP)) {
        throw new Error(`Source missing and zip unavailable: ${relPath}`);
    }

    const target = resolve(root, '.tmp-ombelle-cache', relPath.replaceAll('\\', '/'));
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
            // try next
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

async function uploadThumbnail(uploaded, skipped) {
    const thumb = resolveFirstExisting(THUMB_SRCS);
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
    const banner = resolveFirstExisting(BANNER_SRCS);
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
        const match = resolveFirstExisting([rel]);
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

async function printHeadVerification(uploaded) {
    if (DRY_RUN || uploaded.length === 0) return;
    console.log('\nHead verification:');
    for (const key of uploaded) {
        const meta = await headKey(key);
        console.log(` - ${meta.key} | ${meta.size} bytes | ${meta.type}`);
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
    await uploadGallery(uploaded, skipped);
    await uploadPdfs(uploaded, skipped);

    console.log('Uploaded:');
    for (const key of uploaded) console.log(` - ${key}`);

    if (skipped.length) {
        console.log('\nSkipped:');
        for (const s of skipped) console.log(` - ${s}`);
    }

    await printHeadVerification(uploaded);
}

await main().catch((err) => {
    console.error(err?.message || err);
    process.exit(1);
});

