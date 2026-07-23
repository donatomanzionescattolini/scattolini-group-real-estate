/* eslint-env node */
/**
 * upload-seven-park-residences-video.mjs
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
const REGION = process.env.AWS_REGION || 'us-east-1';
const ACCESS_KEY = process.env.AWS_ACCESS_KEY_ID || '';
const SECRET_KEY = process.env.AWS_SECRET_ACCESS_KEY || '';
const BUCKET = process.env.S3_BUCKET || 'pagina-mama';

const PROJECT_ID = 'seven-park-residences';
const PREFIX = `assets2/desarrollos/${PROJECT_ID}`;
const VIDEO_KEY = `${PREFIX}/video.mp4`;

const SOURCE_DIRS = [
    join(homedir(), 'Downloads', 'Seven Park Residences'),
    join(homedir(), 'Downloads', 'seven-park-residences'),
    join(homedir(), 'Downloads', 'Seven Park'),
];

const s3 = ACCESS_KEY ? new S3Client({
    region: REGION,
    credentials: {accessKeyId: ACCESS_KEY, secretAccessKey: SECRET_KEY}
}) : null;

async function findAndUpload() {
    console.log(`📹 Seven Park Residences (${DRY_RUN ? 'DRY RUN' : 'UPLOAD'})`);
    const videoExtensions = ['.mp4', '.webm', '.mov', '.avi'];

    for (const dir of SOURCE_DIRS) {
        if (!existsSync(dir)) continue;
        for (const file of require('node:fs').readdirSync(dir)) {
            if (!videoExtensions.some(ext => file.toLowerCase().endsWith(ext))) continue;
            const videoPath = join(dir, file);
            console.log(`✓ Found: ${videoPath}`);
            if (DRY_RUN) {
                console.log(`Would upload to: s3://${BUCKET}/${VIDEO_KEY}`);
                return true;
            }
            const data = readFileSync(videoPath);
            await s3.send(new PutObjectCommand({Bucket: BUCKET, Key: VIDEO_KEY, Body: data, ContentType: 'video/mp4'}));
            console.log(`✅ Uploaded!`);
            return true;
        }
    }
    console.error('❌ No video found');
    return false;
}

findAndUpload().then(s => process.exit(s ? 0 : 1));
