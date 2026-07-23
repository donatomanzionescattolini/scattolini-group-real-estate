/* eslint-env node */
/**
 * upload-3000-waterside-video.mjs
 * Uploads promotional video for 3000 Waterside to S3.
 * Usage: node scripts/upload-3000-waterside-video.mjs --upload
 */

import {existsSync, readFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {homedir} from 'node:os';
import {PutObjectCommand, S3Client} from '@aws-sdk/client-s3';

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
const ACCESS_KEY = process.env.AWS_ACCESS_KEY_ID || process.env.VITE_AWS_ACCESS_KEY_ID || '';
const SECRET_KEY = process.env.AWS_SECRET_ACCESS_KEY || process.env.VITE_AWS_SECRET_ACCESS_KEY || '';
const SESSION_TOKEN = process.env.AWS_SESSION_TOKEN || process.env.VITE_AWS_SESSION_TOKEN || undefined;
const BUCKET = process.env.S3_BUCKET || process.env.VITE_S3_BUCKET || 'pagina-mama';

const PROJECT_ID = '3000-waterside';
const AREA_ID = 'ft-lauderdale';
const PREFIX = `assets2/desarrollos/${PROJECT_ID}`;
const VIDEO_KEY = `${PREFIX}/video.mp4`;

const SOURCE_DIRS = [
    join(homedir(), 'Downloads', '3000 Waterside'),
    join(homedir(), 'Downloads', '3000-waterside'),
    join(homedir(), 'Downloads', '3000-waterside-video'),
];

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

async function findVideoFile() {
    const videoExtensions = ['.mp4', '.webm', '.mov', '.avi', '.mkv'];
    for (const dir of SOURCE_DIRS) {
        if (!existsSync(dir)) continue;
        const fs = require('node:fs');
        const files = fs.readdirSync(dir);
        for (const file of files) {
            if (videoExtensions.some(ext => file.toLowerCase().endsWith(ext))) {
                return join(dir, file);
            }
        }
    }
    return null;
}

async function uploadVideo() {
    console.log(`📹 3000 Waterside - Video Upload`);
    console.log(`Mode: ${DRY_RUN ? 'DRY RUN' : 'UPLOAD'}`);
    console.log('---');

    const videoPath = await findVideoFile();
    if (!videoPath) {
        console.error(`❌ No video found. Checked:`);
        SOURCE_DIRS.forEach(d => console.error(`   - ${d}`));
        return false;
    }

    console.log(`✓ Video: ${videoPath}`);
    const stats = require('node:fs').statSync(videoPath);
    console.log(`✓ Size: ${(stats.size / (1024 * 1024)).toFixed(2)} MB`);

    if (DRY_RUN) {
        console.log(`✓ Would upload to: s3://${BUCKET}/${VIDEO_KEY}`);
        const s3Url = `https://${BUCKET}.s3.amazonaws.com/${VIDEO_KEY}`;
        console.log(`\nFor projects.ts: videoUrl: '${s3Url}'`);
        return true;
    }

    try {
        const fileData = readFileSync(videoPath);
        await s3.send(new PutObjectCommand({Bucket: BUCKET, Key: VIDEO_KEY, Body: fileData, ContentType: 'video/mp4'}));
        console.log(`✅ Upload complete!`);
        const s3Url = `https://${BUCKET}.s3.amazonaws.com/${VIDEO_KEY}`;
        console.log(`URL: ${s3Url}`);
        return true;
    } catch (error) {
        console.error(`❌ Failed: ${error.message}`);
        return false;
    }
}

uploadVideo().then(success => process.exit(success ? 0 : 1));
