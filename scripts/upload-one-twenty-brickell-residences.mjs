/* eslint-env node */
import {existsSync, readFileSync} from "node:fs";
import {dirname, resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {PutObjectCommand, S3Client} from "@aws-sdk/client-s3";
import sharp from "sharp";

const __dir = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dir, "..");

function loadDotEnv(path) {
    if (!existsSync(path)) return;
    for (const line of readFileSync(path, "utf-8").split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith("#")) continue;
        const eqIdx = trimmed.indexOf("=");
        if (eqIdx === -1) continue;
        const key = trimmed.slice(0, eqIdx).trim();
        const val = trimmed.slice(eqIdx + 1).trim().replace(/^['"]|['"]$/g, "");
        if (!process.env[key]) process.env[key] = val;
    }
}

loadDotEnv(resolve(root, ".env.local"));
loadDotEnv(resolve(root, ".env"));

const PROJECT_ID = "one-twenty-brickell-residences";
const AREA_ID = "brickell";
const PREFIX = `assets2/desarrollos/${PROJECT_ID}`;
const GALLERY_PREFIX = `${PREFIX}/image-gallery`;
const THUMB_KEYS = [
    `assets2/areas/${AREA_ID}/${PROJECT_ID}.webp`,
    `assets/areas/${AREA_ID}/${PROJECT_ID}.webp`,
];

const REGION = process.env.AWS_REGION || process.env.VITE_AWS_REGION || "us-east-1";
const ACCESS_KEY = process.env.AWS_ACCESS_KEY_ID || process.env.VITE_AWS_ACCESS_KEY_ID || "";
const SECRET_KEY = process.env.AWS_SECRET_ACCESS_KEY || process.env.VITE_AWS_SECRET_ACCESS_KEY || "";
const SESSION_TOKEN = process.env.AWS_SESSION_TOKEN || process.env.VITE_AWS_SESSION_TOKEN || undefined;
const BUCKET = process.env.S3_BUCKET || process.env.VITE_S3_BUCKET || "pagina-mama";

if (!ACCESS_KEY || !SECRET_KEY) {
    console.error("Missing AWS credentials.");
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

const BROWSER_HEADERS = {
    "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
    Accept: "image/avif,image/webp,image/*,application/pdf,*/*",
};

const GALLERY_URLS = [
    "https://onetwenty.miami/assets/images/gallery03/1498bfd4_original.jpg?v=5969fb0c",
    "https://onetwenty.miami/assets/images/gallery03/87d3cc50_original.jpg?v=5969fb0c",
    "https://onetwenty.miami/assets/images/gallery03/9ce987e0_original.jpg?v=5969fb0c",
    "https://onetwenty.miami/assets/images/gallery03/533634eb_original.jpg?v=5969fb0c",
    "https://onetwenty.miami/assets/images/gallery03/265548c3_original.jpg?v=5969fb0c",
    "https://onetwenty.miami/assets/images/gallery03/3ba4ddb8_original.jpg?v=5969fb0c",
    "https://onetwenty.miami/assets/images/gallery03/0c649166_original.jpg?v=5969fb0c",
    "https://onetwenty.miami/assets/images/gallery04/91cec456_original.jpg?v=5969fb0c",
    "https://onetwenty.miami/assets/images/gallery04/044e1ab9_original.jpg?v=5969fb0c",
    "https://onetwenty.miami/assets/images/gallery04/e8b5ce9e_original.jpg?v=5969fb0c",
    "https://onetwenty.miami/assets/images/gallery04/b0b99526_original.jpg?v=5969fb0c",
    "https://onetwenty.miami/assets/images/gallery04/640bf8a9_original.jpg?v=5969fb0c",
    "https://onetwenty.miami/assets/images/gallery01/263bc4ab_original.jpg?v=5969fb0c",
    "https://onetwenty.miami/assets/images/gallery01/2f0b1350_original.jpg?v=5969fb0c",
    "https://onetwenty.miami/assets/images/gallery01/668951ff_original.jpg?v=5969fb0c",
    "https://onetwenty.miami/assets/images/gallery01/c6df1fcb_original.jpg?v=5969fb0c",
];

const BANNER_URL = GALLERY_URLS[0];

async function fetchBuffer(url) {
    const res = await fetch(url, {headers: BROWSER_HEADERS, redirect: "follow"});
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
    return Buffer.from(await res.arrayBuffer());
}

async function optimizeJpeg(buf, maxWidth) {
    return sharp(buf)
        .rotate()
        .resize({width: maxWidth, withoutEnlargement: true})
        .jpeg({quality: 82, mozjpeg: true})
        .toBuffer();
}

async function optimizeWebp(buf) {
    return sharp(buf)
        .rotate()
        .resize({width: 1200, height: 900, fit: "cover", position: "attention", withoutEnlargement: true})
        .webp({quality: 80})
        .toBuffer();
}

async function upload(buffer, key, contentType) {
    console.log(`   uploading -> ${key} (${buffer.length} bytes)`);
    await s3.send(new PutObjectCommand({Bucket: BUCKET, Key: key, Body: buffer, ContentType: contentType}));
}

async function main() {
    console.log(`Project : ${PROJECT_ID}`);
    console.log(`Bucket  : ${BUCKET}`);
    console.log(`Target  : s3://${BUCKET}/${PREFIX}\n`);

    const uploaded = [];
    const skipped = [];

    try {
        const bannerBuf = await optimizeJpeg(await fetchBuffer(BANNER_URL), 2560);
        await upload(bannerBuf, `${PREFIX}/banner.jpg`, "image/jpeg");
        uploaded.push(`${PREFIX}/banner.jpg`);

        const thumbBuf = await optimizeWebp(await fetchBuffer(BANNER_URL));
        for (const key of THUMB_KEYS) {
            await upload(thumbBuf, key, "image/webp");
            uploaded.push(key);
        }
    } catch (err) {
        skipped.push(`Banner/thumbnail failed: ${err.message}`);
    }

    let index = 1;
    for (const url of GALLERY_URLS) {
        try {
            const buf = await optimizeJpeg(await fetchBuffer(url), 2400);
            const key = `${GALLERY_PREFIX}/image (${index}).jpg`;
            await upload(buf, key, "image/jpeg");
            uploaded.push(key);
            index += 1;
        } catch (err) {
            skipped.push(`Gallery failed (${url}): ${err.message}`);
        }
    }

    console.log("\nUploaded:");
    for (const key of uploaded) console.log(` - ${key}`);

    if (skipped.length) {
        console.log("\nSkipped:");
        for (const msg of skipped) console.log(` - ${msg}`);
    }

    console.log(`\nGallery images uploaded: ${uploaded.filter((k) => k.includes("/image-gallery/")).length}`);
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});
