import {PutObjectCommand, S3Client} from '@aws-sdk/client-s3';
import fs from 'fs';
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

    const files = [
        {
            local: 'C:\\Users\\donat\\Downloads\\lauderdale-staging\\extras\\The Lauderdale - EB-5 Brochure.pdf',
            s3: 'brochure.pdf',
            contentType: 'application/pdf'
        },
        {
            local: 'C:\\Users\\donat\\Downloads\\lauderdale-staging\\extras\\Fact Sheet - The Lauderdale.pdf',
            s3: 'hoja.pdf',
            contentType: 'application/pdf'
        },
        {
            local: 'C:\\Users\\donat\\Downloads\\lauderdale-staging\\extras\\The Lauderdale - Floor Plans.pdf',
            s3: 'planos.pdf',
            contentType: 'application/pdf'
        },
        {
            local: 'C:\\Users\\donat\\Downloads\\lauderdale-staging\\extras\\thelauderdale_video1.mp4',
            s3: 'video.mp4',
            contentType: 'video/mp4'
        }
    ];

    for (const file of files) {
        const body = fs.readFileSync(file.local);
        // Choose S3 key location: PDFs go under /pdfs, others at project root
        const key = file.contentType && file.contentType.startsWith('application/pdf')
            ? `assets2/desarrollos/${projectId}/pdfs/${file.s3}`
            : `assets2/desarrollos/${projectId}/${file.s3}`;

        await client.send(
            new PutObjectCommand({
                Bucket: 'pagina-mama',
                Key: key,
                Body: body,
                ContentType: file.contentType || 'application/octet-stream'
            })
        );
        console.log(`✓ Uploaded ${file.s3}`);
    }
    console.log('Upload complete');
}

upload().catch(e => {
    console.error('Error:', e.message);
    process.exit(1);
});
