import {PutObjectCommand, S3Client} from '@aws-sdk/client-s3';
import fs from 'fs';
import sharp from 'sharp';
import {dirname, resolve} from 'path';
import {fileURLToPath} from 'url';

function loadDotEnv(path) {
    if (!fs.existsSync(path)) return;
    for (const line of fs.readFileSync(path, 'utf-8').split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        const eqIdx = trimmed.indexOf('=');
        if (eqIdx === -1) continue;
        const key = trimmed.slice(0, eqIdx).trim();
        const val = trimmed.slice(eqIdx + 1).trim().replace(/^['"]|['"]$/g, '');
        if (!process.env[key]) process.env[key] = val;
    }
}

const __dir = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dir, '..');
loadDotEnv(resolve(root, '.env.local'));
loadDotEnv(resolve(root, '.env'));

const ACCESS_KEY = process.env.AWS_ACCESS_KEY_ID || process.env.VITE_AWS_ACCESS_KEY_ID;
const SECRET_KEY = process.env.AWS_SECRET_ACCESS_KEY || process.env.VITE_AWS_SECRET_ACCESS_KEY;

async function upload() {
    const client = new S3Client({
        region: 'us-east-1',
        credentials: {
            accessKeyId: ACCESS_KEY,
            secretAccessKey: SECRET_KEY
        }
    });

    const projectId = 'the-lauderdale';
    const sourceDir = 'C:\\Users\\donat\\Downloads\\lauderdale-images-retry';

    const files = fs.readdirSync(sourceDir).filter(f => f.match(/\.(png|jpg|jpeg)$/i)).sort();

    // First file is banner
    if (files.length > 0) {
        const banner = files[0];
        console.log(`Optimizing banner: ${banner}`);
        const bannerBuffer = await sharp(resolve(sourceDir, banner))
            .resize(2560, 1440, {fit: 'cover', withoutEnlargement: true})
            .jpeg({quality: 82, mozjpeg: true})
            .toBuffer();

        await client.send(
            new PutObjectCommand({
                Bucket: 'pagina-mama',
                Key: `assets2/desarrollos/${projectId}/banner.jpg`,
                Body: bannerBuffer,
                ContentType: 'image/jpeg'
            })
        );
        console.log('✓ Banner uploaded');
    }

    // Rest are gallery
    console.log(`Uploading ${files.length - 1} gallery images...`);
    for (let i = 1; i < files.length; i++) {
        const file = files[i];
        const galleryIndex = i;

        const imageBuffer = await sharp(resolve(sourceDir, file))
            .resize(2400, 1600, {fit: 'cover', withoutEnlargement: true})
            .jpeg({quality: 82, mozjpeg: true})
            .toBuffer();

        await client.send(
            new PutObjectCommand({
                Bucket: 'pagina-mama',
                Key: `assets2/desarrollos/${projectId}/image-gallery/image (${galleryIndex}).jpg`,
                Body: imageBuffer,
                ContentType: 'image/jpeg'
            })
        );
        console.log(`✓ Gallery image ${galleryIndex}`);
    }

    console.log('Upload complete');
}

upload().catch(e => {
    console.error('Error:', e.message);
    process.exit(1);
});
