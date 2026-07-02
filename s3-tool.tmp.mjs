// S3 helper: node s3-tool.mjs list <prefix> | node s3-tool.mjs upload <localFile> <key> [contentType]
import { S3Client, ListObjectsV2Command, PutObjectCommand } from '@aws-sdk/client-s3';
import { readFileSync } from 'fs';
import path from 'path';

const repo = 'c:/Users/donat/IdeaProjects/scattolini-group-real-estate';
const env = Object.fromEntries(
  readFileSync(path.join(repo, '.env.local'), 'utf8')
    .split(/\r?\n/).filter(l => l.includes('='))
    .map(l => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; })
);

const client = new S3Client({
  region: env.VITE_AWS_REGION || 'us-east-1',
  credentials: { accessKeyId: env.VITE_AWS_ACCESS_KEY_ID, secretAccessKey: env.VITE_AWS_SECRET_ACCESS_KEY },
});
const Bucket = env.VITE_S3_BUCKET || 'pagina-mama';

const types = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.pdf': 'application/pdf', '.mp4': 'video/mp4' };

const [cmd, a, b, c] = process.argv.slice(2);
if (cmd === 'list') {
  let token, keys = [];
  do {
    const r = await client.send(new ListObjectsV2Command({ Bucket, Prefix: a, ContinuationToken: token }));
    keys.push(...(r.Contents ?? []).map(o => `${o.Key}\t${o.Size}`));
    token = r.NextContinuationToken;
  } while (token);
  console.log(keys.length ? keys.join('\n') : '(empty)');
} else if (cmd === 'upload') {
  const ContentType = c || types[path.extname(a).toLowerCase()] || 'application/octet-stream';
  await client.send(new PutObjectCommand({ Bucket, Key: b, Body: readFileSync(a), ContentType }));
  console.log(`uploaded ${b} (${ContentType})`);
} else {
  console.error('usage: list <prefix> | upload <file> <key> [type]');
  process.exit(1);
}
