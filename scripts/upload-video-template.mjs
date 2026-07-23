/* eslint-env node */
/**
 * upload-video-template.mjs
 * --------------------------------------------------------------------------
 * Generic template for uploading project promotional videos to S3.
 *
 * Usage:
 *   cp scripts/upload-video-template.mjs scripts/upload-{project-id}-video.mjs
 *   # Edit the template variables below
 *   node scripts/upload-{project-id}-video.mjs --dry
 *   node scripts/upload-{project-id}-video.mjs --upload
 *
 * Video Requirements:
 *   - Format: MP4, WebM, or similar web-friendly format
 *   - Resolution: 1080p or higher recommended
 *   - Duration: 30-120 seconds
 *   - Size: < 50MB recommended
 *   - Location: C:\Users\donat\Downloads\{project-folder}\video.{ext}
 * --------------------------------------------------------------------------
 */

import {existsSync, readFileSync} from 'node:fs';
import {dirname, extname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {homedir} from 'node:os';
import {HeadObjectCommand, PutObjectCommand, S3Client,} from '@aws-sdk/client-s3';

const __dir = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dir, '..');

// ======================== CONFIGURATION ========================
// TODO: Edit these values for each project
const PROJECT_ID = 'YOUR-PROJECT-ID'; // e.g., '3000-waterside'
const AREA_ID = 'YOUR-AREA-ID'; // e.g., 'ft-lauderdale'
const VIDEO_SOURCE_FOLDER = join(
    homedir(),
    'Downloads',
    'YOUR-PROJECT-FOLDER' // e.g., 'Downloads\\3000 Waterside\\video.mp4'
);

// ======================== END CONFIGURATION ========================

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
const ACCESS_KEY = process.env.AWS_ACCESS_KEY_ID || process.env.VITE_AWS_ACCESS_KEY_ID || '';
const SECRET_KEY = process.env.AWS_SECRET_ACCESS_KEY || process.env.VITE_AWS_SECRET_ACCESS_KEY || '';
const SESSION_TOKEN = process.env.AWS_SESSION_TOKEN || process.env.VITE_AWS_SESSION_TOKEN || undefined;
const BUCKET = process.env.S3_BUCKET || process.env.VITE_S3_BUCKET || 'pagina-mama';

if (!DRY_RUN && (!ACCESS_KEY || !SECRET_KEY)) {
    console.error('Missing AWS credentials. Use --dry to test without uploading.');
    process.exit(1);
}

const s3 = ACCESS_KEY
    ? new S3Client({
        region: REGION,
        credentials: {
            accessKeyId: ACCESS_KEY,
            secretAccessKey: SECRET_KEY,
            ...(SESSION_TOKEN ? {sessionToken: SESSION_TOKEN} : {}),
        },
    })
    : null;

const PREFIX = `assets2/desarrollos/${PROJECT_ID}`;

async function findVideoFile() {
    if (!existsSync(VIDEO_SOURCE_FOLDER)) {
        console.error(`Source folder not found: ${VIDEO_SOURCE_FOLDER}`);
        console.error('Please ensure the video file is in the Downloads folder.');
        return null;
    }

    const videoExtensions = ['.mp4', '.webm', '.mov', '.avi', '.mkv'];
    let videoPath = null;

    // Try to find video with standard name first
    for (const ext of videoExtensions) {
        const candidate = join(VIDEO_SOURCE_FOLDER, `video${ext}`);
        if (existsSync(candidate)) {
            videoPath = candidate;
            break;
        }
    }

    // If not found, look for any video file in the folder
    if (!videoPath) {
        const fs = require('node:fs');
        const files = fs.readdirSync(VIDEO_SOURCE_FOLDER);
        for (const file of files) {
            if (videoExtensions.some(ext => file.toLowerCase().endsWith(ext))) {
                videoPath = join(VIDEO_SOURCE_FOLDER, file);
                break;
            }
        }
    }

    return videoPath;
}

async function uploadVideo() {
    console.log(`📹 Uploading video for project: ${PROJECT_ID}`);
    console.log(`Area: ${AREA_ID}`);
    console.log(`Source folder: ${VIDEO_SOURCE_FOLDER}`);
    console.log(`Bucket: ${BUCKET}`);
    console.log(`Region: ${REGION}`);
    console.log(`Mode: ${DRY_RUN ? 'DRY RUN (no upload)' : 'UPLOAD'}`);
    console.log('---');

    const videoPath = await findVideoFile();
    if (!videoPath) {
        console.error('❌ No video file found in source folder.');
        console.error(`Please place a video file in: ${VIDEO_SOURCE_FOLDER}`);
        return false;
    }

    console.log(`✓ Found video: ${videoPath}`);

    const stats = require('node:fs').statSync(videoPath);
    const sizeMB = (stats.size / (1024 * 1024)).toFixed(2);
    console.log(`✓ Size: ${sizeMB} MB`);

    const ext = extname(videoPath).toLowerCase();
    let mimeType = 'video/mp4';
    if (ext === '.webm') mimeType = 'video/webm';
    else if (ext === '.mov') mimeType = 'video/quicktime';

    const videoKey = `${PREFIX}/video.mp4`;
    console.log(`✓ S3 Key: s3://${BUCKET}/${videoKey}`);

    if (DRY_RUN) {
        console.log('✓ Dry run complete. Use --upload to perform actual upload.');
        const s3Url = `https://${BUCKET}.s3.amazonaws.com/${videoKey}`;
        console.log(`\nTo use in projects.ts:`);
        console.log(`videoUrl: '${s3Url}'`);
        return true;
    }

    // Check if file already exists
    try {
        await s3.send(new HeadObjectCommand({Bucket: BUCKET, Key: videoKey}));
        console.log('⚠️  Video already exists on S3. Overwriting...');
    } catch (e) {
        if (e.name !== 'NotFound') {
            console.log('✓ Video does not exist yet. Creating new.');
        }
    }

    try {
        const fileData = readFileSync(videoPath);
        await s3.send(
            new PutObjectCommand({
                Bucket: BUCKET,
                Key: videoKey,
                Body: fileData,
                ContentType: mimeType,
            })
        );
        console.log(`✅ Upload complete!`);
        const s3Url = `https://${BUCKET}.s3.amazonaws.com/${videoKey}`;
        console.log(`\nS3 URL: ${s3Url}`);
        console.log(`\nUpdate projects.ts with:`);
        console.log(`videoUrl: '${s3Url}'`);
        return true;
    } catch (error) {
        console.error('❌ Upload failed:', error.message);
        return false;
    }
}

// Main execution
uploadVideo().then(success => {
    process.exit(success ? 0 : 1);
});
