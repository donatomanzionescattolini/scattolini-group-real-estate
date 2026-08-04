/* eslint-env node */
import {existsSync, readdirSync, readFileSync, statSync} from 'node:fs';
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

const REGION = process.env.AWS_REGION || process.env.VITE_AWS_REGION || 'us-east-1';
const ACCESS_KEY = process.env.AWS_ACCESS_KEY_ID || process.env.VITE_AWS_ACCESS_KEY_ID || '';
const SECRET_KEY = process.env.AWS_SECRET_ACCESS_KEY || process.env.VITE_AWS_SECRET_ACCESS_KEY || '';
const SESSION_TOKEN = process.env.AWS_SESSION_TOKEN || process.env.VITE_AWS_SESSION_TOKEN || undefined;
const BUCKET = process.env.S3_BUCKET || process.env.VITE_S3_BUCKET || 'pagina-mama';
const SOURCE_ROOT = process.env.SOURCE_ROOT || join(homedir(), 'Downloads', 'project-media-dl', 'upload-staged');

const PROJECTS = [
    {id: 'ritz-carlton-pompano-beach', areaId: 'pompano-beach'},
    {id: 'ocean-580', areaId: 'pompano-beach'},
    {id: 'waldorf-astoria-pompano-beach', areaId: 'pompano-beach'},
    {id: 'salato', areaId: 'pompano-beach'},
    {id: 'rose-wynwood', areaId: 'wynwood'},
    {id: 'spectre', areaId: 'edgewater'},
    {id: 'nora-house', areaId: 'west-palm-beach'},
    {id: 'olara', areaId: 'west-palm-beach'},
    {id: 'sage-intracoastal', areaId: 'ft-lauderdale'},
];

if (!ACCESS_KEY || !SECRET_KEY) {
    console.error('Missing AWS credentials (VITE_AWS_ACCESS_KEY_ID / VITE_AWS_SECRET_ACCESS_KEY).');
    process.exit(1);
}

const s3 = new S3Client({
    region: REGION,
    credentials: {
        accessKeyId: ACCESS_KEY,
        secretAccessKey: SECRET_KEY,
        ...(SESSION_TOKEN ? {sessionToken: SESSION_TOKEN} : {}),
    },
});

function mustExist(path) {
    if (!existsSync(path)) throw new Error(`Missing file: ${path}`);
    return path;
}

function sortedFiles(dir) {
    return readdirSync(dir)
        .map((name) => join(dir, name))
        .filter((path) => statSync(path).isFile())
        .sort((a, b) => a.localeCompare(b, undefined, {numeric: true, sensitivity: 'base'}));
}

async function uploadBuffer(key, contentType, buffer) {
    await s3.send(new PutObjectCommand({Bucket: BUCKET, Key: key, Body: buffer, ContentType: contentType}));
    const head = await s3.send(new HeadObjectCommand({Bucket: BUCKET, Key: key}));
    return Number(head.ContentLength || 0);
}

async function uploadFile(key, contentType, file) {
    const buffer = readFileSync(file);
    return uploadBuffer(key, contentType, buffer);
}

async function optimizeBanner(file) {
    return sharp(file)
        .rotate()
        .resize({width: 2560, withoutEnlargement: true})
        .jpeg({quality: 82, mozjpeg: true})
        .toBuffer();
}

async function optimizeGallery(file) {
    return sharp(file)
        .rotate()
        .resize({width: 2400, withoutEnlargement: true})
        .jpeg({quality: 82, mozjpeg: true})
        .toBuffer();
}

async function optimizeThumb(file) {
    return sharp(file)
        .rotate()
        .resize({width: 1200, withoutEnlargement: true})
        .webp({quality: 80})
        .toBuffer();
}

async function uploadProject({id, areaId}) {
    const projectDir = mustExist(join(SOURCE_ROOT, id));
    const galleryDir = mustExist(join(projectDir, 'gallery'));
    const pdfDir = join(projectDir, 'pdfs');
    const baseKey = `assets2/desarrollos/${id}`;
    const thumbKeys = [
        `assets2/areas/${areaId}/${id}.webp`,
        `assets/areas/${areaId}/${id}.webp`,
    ];

    const bannerSource = mustExist(
        readdirSync(projectDir)
            .map((name) => join(projectDir, name))
            .find((path) => statSync(path).isFile() && /^banner\./i.test(path.split('\\').pop() || '')) || ''
    );
    const bannerBuffer = await optimizeBanner(bannerSource);
    const thumbBuffer = await optimizeThumb(bannerSource);
    const galleryFiles = sortedFiles(galleryDir);

    console.log(`\n[${id}]`);
    console.log(`  banner: ${bannerSource}`);
    console.log(`  gallery count: ${galleryFiles.length}`);

    await uploadBuffer(`${baseKey}/banner.jpg`, 'image/jpeg', bannerBuffer);
    for (let i = 0; i < galleryFiles.length; i += 1) {
        const galleryBuffer = await optimizeGallery(galleryFiles[i]);
        await uploadBuffer(`${baseKey}/image-gallery/image (${i + 1}).jpg`, 'image/jpeg', galleryBuffer);
    }
    for (const thumbKey of thumbKeys) {
        await uploadBuffer(thumbKey, 'image/webp', thumbBuffer);
    }

    if (existsSync(pdfDir)) {
        for (const pdfPath of sortedFiles(pdfDir)) {
            await uploadFile(`${baseKey}/pdfs/${pdfPath.split('\\').pop()}`, 'application/pdf', pdfPath);
        }
    }

    const videoPath = join(projectDir, 'video.mp4');
    if (existsSync(videoPath)) {
        await uploadFile(`${baseKey}/video.mp4`, 'video/mp4', videoPath);
    }
}

async function main() {
    console.log(`Source root: ${SOURCE_ROOT}`);
    console.log(`Bucket: s3://${BUCKET}\n`);

    for (const project of PROJECTS) {
        await uploadProject(project);
    }

    console.log('\nUpload complete.');
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});
