/* eslint-env node */
/**
 * upload-vineyards.mjs
 * --------------------------------------------------------------------------
 * Downloads Vineyards (D.R. Horton — Davie, FL) media from drhorton.com and
 * uploads it to the S3 bucket following the site's media conventions:
 *
 *   assets2/desarrollos/vineyards/banner.jpg
 *   assets2/desarrollos/vineyards/image-gallery/image (N).jpg
 *   assets2/desarrollos/vineyards/pdfs/hoja.pdf
 *   assets2/areas/davie/vineyards.webp   (+ assets/areas mirror)
 *
 * Usage:
 *   node scripts/upload-vineyards.mjs           # dry run (no uploads)
 *   node scripts/upload-vineyards.mjs --upload  # actually upload
 */
import {existsSync, readFileSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {HeadObjectCommand, PutObjectCommand, S3Client} from '@aws-sdk/client-s3';
import sharp from 'sharp';

const __dir = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dir, '..');

function loadDotEnv(path) {
    if (!existsSync(path)) return;
    for (const line of readFileSync(path, 'utf-8').split(/\r?\n/)) {
        const t = line.trim();
        if (!t || t.startsWith('#')) continue;
        const eq = t.indexOf('=');
        if (eq === -1) continue;
        const key = t.slice(0, eq).trim();
        const val = t.slice(eq + 1).trim().replace(/^['"]|['"]$/g, '');
        if (!process.env[key]) process.env[key] = val;
    }
}

loadDotEnv(resolve(root, '.env.local'));
loadDotEnv(resolve(root, '.env'));

const args = process.argv.slice(2);
const DRY_RUN = !args.includes('--upload');

const REGION = process.env.AWS_REGION || process.env.VITE_AWS_REGION || 'us-east-1';
const BUCKET = process.env.S3_BUCKET || process.env.VITE_S3_BUCKET || 'pagina-mama';
const ACCESS_KEY = process.env.AWS_ACCESS_KEY_ID || process.env.VITE_AWS_ACCESS_KEY_ID || '';
const SECRET_KEY = process.env.AWS_SECRET_ACCESS_KEY || process.env.VITE_AWS_SECRET_ACCESS_KEY || '';
const SESSION_TOKEN = process.env.AWS_SESSION_TOKEN || process.env.VITE_AWS_SESSION_TOKEN || undefined;

const PROJECT_ID = 'vineyards';
const AREA_ID = 'davie';
const PREFIX = `assets2/desarrollos/${PROJECT_ID}`;

const DRH = 'https://www.drhorton.com';
const MEDIA = `${DRH}/-/media/drhorton/productcatalog/570-southeast-florida/57532-vineyards`;
const TH = `${MEDIA}/575330000-vineyards-th`;

// Banner: full-resolution og:image (community rendering).
const BANNER_URL = `${TH}/spykes_5_unit_2.jpg?rev=0acf5d1964a44c41a90ba067ee5dbff4&hash=52E7C7B5DE6C67F43319B07194C7C10B`;

// Gallery: every project photo/rendering exposed on the community page.
const GALLERY_URLS = [
    `${TH}/spykes_5_unit_2.jpg?as=1&w=1280&rev=0acf5d1964a44c41a90ba067ee5dbff4&hash=A3FBCB693E47233E82ED7F3541C839C2`,
    `${TH}/spykes_5_unit_1.jpg?as=1&w=1280&rev=36491a8e5e8d49639f2c41df9a6479d0&hash=6B7BF0CEDC5A68848073228CFEC6907F`,
    `${TH}/spykes_4_unit_2.jpg?as=1&w=1280&rev=8014068eb2f74608af50d01a9f637c44&hash=432E36F96473BD10E26A44B1C541204F`,
    `${TH}/spykes_4unit_1.jpg?as=1&w=1280&rev=3acc391f19b543549baae1b76c599657&hash=4D0DA433FDA9846BD9BFC4CCB6ADC61F`,
    `${TH}/spykes_from_griffin.jpg?as=1&w=1280&rev=6d414304c65848a9b6b39727a8315ced&hash=B1F629D8905C92E2ECC5BFE1E42EECEA`,
    `${TH}/spykes_from_73rd.jpg?as=1&w=1280&rev=25b9e6a3395346008eb4d9f31e84072e&hash=B7677B95F6C444DE0D3B9DD357D1117C`,
    `${TH}/merritt_classic-6-4-22.jpg?as=1&w=1280&rev=b2ac865fb2a248d580a6e565854be579&hash=55F360AC331EB64C4617D0260C2FA478`,
    `${TH}/merritt_coastal-6-4-22.jpg?as=1&w=1280&rev=1206fb80e2ff4113bc959456b36f982a&hash=09C7B181CECF7C276C9412CB4E36FD0B`,
    `${TH}/merritt_contemporary-2-11-22.jpg?as=1&w=1280&rev=4cddfd596e9c4ab295b44f665a58ab43&hash=D3B1645B90D9EA07DD0E3276997BDBA6`,
    `${TH}/merritt_modern-2-11-22.jpg?as=1&w=1280&rev=5932f2a297b049c692d7b60bffd0ead1&hash=7FFE3387717468A4B07E9029BC9F1321`,
    `${TH}/robieclassic_2-7-22.jpg?as=1&w=1280&rev=c3407e5495574cfeb4c6ab425946aa0b&hash=72F6D0305B38A4B4DBE3F87513D0533C`,
    `${TH}/robiecoastal_2-7-22.jpg?as=1&w=1280&rev=0528efb5345944c7b9f3861a0234763f&hash=2499B50AD77D4D43A0B38B167B60833E`,
    `${TH}/robiecontemporary_2-11-22.jpg?as=1&w=1280&rev=fdac9c50d9c1471bb62037ae779cfc05&hash=F7A9DC6968D4F086C2FC18FB73B40B75`,
    `${TH}/robiemodern_2-11-22.jpg?as=1&w=1280&rev=9e936444d373466295dfe7ee09966db3&hash=32845B73F58A470ED035CB553A947686`,
    `${TH}/pontevedra_classic_2-14-22.jpg?as=1&w=1280&rev=0ab090f314804fd9a6a9ab95d40da794&hash=D48B8C18A95E90A50F41EDDB6132F4C9`,
    `${TH}/pontevedra_coastal_3-2-22.jpg?as=1&w=1280&rev=184fc3e2b43d44f59c9a8674583ce901&hash=C3B826585E83602A7AB8210E26DE250B`,
    `${TH}/pontevedra_contemporary_3-2-22.jpg?as=1&w=1280&rev=65c8db4c36e64afd8bf2c72f74a06d44&hash=557CC15382E98286DC70B6ACBFC5E67F`,
    `${TH}/pontevedra_modern_3-2-22.jpg?as=1&w=1280&rev=f01a7f66b21e4591ac6ef072f7d2715a&hash=04B108676C46F2454A882CF798C6A0E1`,
    `${MEDIA}/vineyards_spykes_sp2.jpg?rev=15b09c322bf547c3a3880a14d5b40a9b&hash=676EA1111542F7E5305D802986524D05`, // community site plan
];

// Community description / fact sheet PDF published by D.R. Horton.
const PDF_URLS = {
    hoja: 'https://www05.drhorton.com/website/code/Community-Description-Uploads/FL/SE-FL/Vineyards-EBR.pdf',
};

const HEADERS = {
    'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
    Accept: 'image/avif,image/webp,image/*,application/pdf,*/*',
    Referer: 'https://www.drhorton.com/florida/southeast-florida/davie/vineyards',
};

if (!DRY_RUN && (!ACCESS_KEY || !SECRET_KEY)) {
    console.error('Missing AWS credentials (AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY or VITE_ equivalents).');
    process.exit(1);
}

const s3 = DRY_RUN
    ? null
    : new S3Client({
        region: REGION,
        credentials: {
            accessKeyId: ACCESS_KEY,
            secretAccessKey: SECRET_KEY,
            ...(SESSION_TOKEN ? {sessionToken: SESSION_TOKEN} : {}),
        },
    });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchBuffer(url) {
    const res = await fetch(url, {headers: HEADERS, redirect: 'follow'});
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
    return Buffer.from(await res.arrayBuffer());
}

async function upload(buffer, key, contentType) {
    if (DRY_RUN) {
        console.log(`  [dry] would upload ${key} (${Math.round(buffer.length / 1024)} KB)`);
        return;
    }
    await s3.send(new PutObjectCommand({Bucket: BUCKET, Key: key, Body: buffer, ContentType: contentType}));
    console.log(`  uploaded ${key} (${Math.round(buffer.length / 1024)} KB)`);
}

async function headKey(key) {
    const r = await s3.send(new HeadObjectCommand({Bucket: BUCKET, Key: key}));
    return {key, size: r.ContentLength || 0, type: r.ContentType || ''};
}

const toJpeg = (buf, width) =>
    sharp(buf).rotate().resize({width, withoutEnlargement: true}).jpeg({quality: 84, mozjpeg: true}).toBuffer();

const toThumbWebp = (buf) =>
    sharp(buf)
        .rotate()
        .resize({width: 1200, height: 900, fit: 'cover', position: 'attention', withoutEnlargement: true})
        .webp({quality: 80})
        .toBuffer();

async function main() {
    console.log(`Mode   : ${DRY_RUN ? 'DRY-RUN (no upload)' : 'UPLOAD'}`);
    console.log(`Target : s3://${BUCKET}/${PREFIX}\n`);

    const uploaded = [];
    const skipped = [];

    // Banner + area thumbnail (from the same hero rendering).
    console.log('Banner / thumbnail:');
    try {
        const bannerBuf = await fetchBuffer(BANNER_URL);
        await upload(await toJpeg(bannerBuf, 2560), `${PREFIX}/banner.jpg`, 'image/jpeg');
        uploaded.push(`${PREFIX}/banner.jpg`);
        const thumb = await toThumbWebp(bannerBuf);
        for (const key of [`assets2/areas/${AREA_ID}/${PROJECT_ID}.webp`, `assets/areas/${AREA_ID}/${PROJECT_ID}.webp`]) {
            await upload(thumb, key, 'image/webp');
            uploaded.push(key);
        }
    } catch (err) {
        skipped.push(`banner: ${err.message}`);
    }

    // Gallery.
    console.log('\nGallery:');
    let i = 1;
    for (const url of GALLERY_URLS) {
        try {
            const buf = await fetchBuffer(url);
            await sleep(250);
            const meta = await sharp(buf).metadata();
            if (!meta.width || meta.width < 600) {
                skipped.push(`gallery (${url.split('/').pop().split('?')[0]}): too small (${meta.width}px)`);
                continue;
            }
            const key = `${PREFIX}/image-gallery/image (${i}).jpg`;
            await upload(await toJpeg(buf, 2200), key, 'image/jpeg');
            uploaded.push(key);
            i += 1;
        } catch (err) {
            skipped.push(`gallery (${url.split('/').pop().split('?')[0]}): ${err.message}`);
        }
    }

    // PDFs.
    console.log('\nPDFs:');
    for (const [name, url] of Object.entries(PDF_URLS)) {
        try {
            const buf = await fetchBuffer(url);
            if (buf.length < 10_000) throw new Error('file too small — likely an error page');
            const key = `${PREFIX}/pdfs/${name}.pdf`;
            await upload(buf, key, 'application/pdf');
            uploaded.push(key);
        } catch (err) {
            skipped.push(`pdf (${name}): ${err.message}`);
        }
    }

    console.log(`\nDone. ${uploaded.length} object(s) ${DRY_RUN ? 'would be ' : ''}uploaded.`);
    if (skipped.length) {
        console.log('Skipped:');
        for (const s of skipped) console.log(` - ${s}`);
    }

    if (!DRY_RUN && uploaded.length) {
        console.log('\nHead verification:');
        for (const key of uploaded) {
            const meta = await headKey(key);
            console.log(` - ${meta.key} | ${meta.size} bytes | ${meta.type}`);
        }
    }
}

main().catch((err) => {
    console.error(err?.message || err);
    process.exit(1);
});

