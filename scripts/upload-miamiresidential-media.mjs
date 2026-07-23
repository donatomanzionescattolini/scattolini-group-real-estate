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
        const idx = trimmed.indexOf("=");
        if (idx === -1) continue;
        const key = trimmed.slice(0, idx).trim();
        const val = trimmed.slice(idx + 1).trim().replace(/^['"]|['"]$/g, "");
        if (!process.env[key]) process.env[key] = val;
    }
}

loadDotEnv(resolve(root, ".env.local"));
loadDotEnv(resolve(root, ".env"));

const REGION = process.env.AWS_REGION || process.env.VITE_AWS_REGION || "us-east-1";
const ACCESS_KEY = process.env.AWS_ACCESS_KEY_ID || process.env.VITE_AWS_ACCESS_KEY_ID || "";
const SECRET_KEY = process.env.AWS_SECRET_ACCESS_KEY || process.env.VITE_AWS_SECRET_ACCESS_KEY || "";
const SESSION_TOKEN = process.env.AWS_SESSION_TOKEN || process.env.VITE_AWS_SESSION_TOKEN || undefined;
const BUCKET = process.env.S3_BUCKET || process.env.VITE_S3_BUCKET || "pagina-mama";

if (!ACCESS_KEY || !SECRET_KEY) {
    console.error("Missing AWS credentials in env vars.");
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

const projectsTs = readFileSync(resolve(root, "src", "data", "projects.ts"), "utf-8");

function parseWebImageProjects(content) {
    const out = [];
    const re = /\{ id: '([^']+)',[\s\S]*?areaId: '([^']+)'[\s\S]*?image: '([^']+)'[\s\S]*?\},/g;
    let m;
    while ((m = re.exec(content)) !== null) {
        const [, id, areaId, image] = m;
        if (!image.includes("miamiresidential.com/wp-content/uploads/")) continue;
        out.push({id, areaId, image});
    }
    return out;
}

async function fetchBuffer(url) {
    const res = await fetch(url, {
        headers: {
            "User-Agent": "ScattoliniGroup/1.0 (media-sync)",
            Accept: "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
        },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return Buffer.from(await res.arrayBuffer());
}

async function upload(buffer, key, contentType) {
    await s3.send(new PutObjectCommand({Bucket: BUCKET, Key: key, Body: buffer, ContentType: contentType}));
}

async function buildJpeg(buffer, width) {
    return sharp(buffer)
        .rotate()
        .resize({width, withoutEnlargement: true})
        .jpeg({quality: 82, mozjpeg: true})
        .toBuffer();
}

async function buildThumbWebp(buffer) {
    return sharp(buffer)
        .rotate()
        .resize({width: 1200, height: 900, fit: "cover", position: "attention", withoutEnlargement: true})
        .webp({quality: 80})
        .toBuffer();
}

async function main() {
    const projects = parseWebImageProjects(projectsTs);
    console.log(`Projects with MiamiResidential media: ${projects.length}`);

    const uploaded = [];
    const failed = [];

    for (let i = 0; i < projects.length; i += 1) {
        const p = projects[i];
        const prefix = `assets2/desarrollos/${p.id}`;
        process.stdout.write(`\n[${i + 1}/${projects.length}] ${p.id}\n`);

        try {
            const src = await fetchBuffer(p.image);
            const banner = await buildJpeg(src, 2560);
            const gallery = await buildJpeg(src, 2200);
            const thumb = await buildThumbWebp(src);

            const keys = [
                {key: `${prefix}/banner.jpg`, body: banner, type: "image/jpeg"},
                {key: `${prefix}/image-gallery/image (1).jpg`, body: gallery, type: "image/jpeg"},
                {key: `assets2/areas/${p.areaId}/${p.id}.webp`, body: thumb, type: "image/webp"},
                {key: `assets/areas/${p.areaId}/${p.id}.webp`, body: thumb, type: "image/webp"},
            ];

            for (const k of keys) {
                await upload(k.body, k.key, k.type);
                uploaded.push(k.key);
            }
            process.stdout.write(`  uploaded ${keys.length} objects\n`);
        } catch (err) {
            const msg = `${p.id}: ${err?.message || String(err)}`;
            failed.push(msg);
            process.stdout.write(`  failed ${msg}\n`);
        }
    }

    console.log(`\nUploaded objects: ${uploaded.length}`);
    if (failed.length) {
        console.log(`Failed projects: ${failed.length}`);
        for (const f of failed) console.log(` - ${f}`);
    } else {
        console.log("All projects uploaded successfully.");
    }
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});

