import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import fs from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { homedir } from 'os';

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
      local: 'C:\\Users\\donat\\Downloads\\lauderdale-staging\\EB-5 Investment 101\\EB-5 Investor Process.pdf',
      s3: 'brochure.pdf'
    },
    {
      local: 'C:\\Users\\donat\\Downloads\\lauderdale-staging\\Development Team\\Trusted Development Partners.pdf',
      s3: 'hoja.pdf'
    }
  ];
  
  for (const file of files) {
    const body = fs.readFileSync(file.local);
    const key = `assets2/desarrollos/${projectId}/pdfs/${file.s3}`;
    await client.send(
      new PutObjectCommand({
        Bucket: 'pagina-mama',
        Key: key,
        Body: body,
        ContentType: 'application/pdf'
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
