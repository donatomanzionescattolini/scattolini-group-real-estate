/* eslint-env node */
//
// Uploads Anantara Residences Miami media (renderings + PDFs) to S3 so the
// project page at /projects/anantara renders with real imagery.
//
// Source files are the local "anantara-extract" folder the developer received.
// Point SOURCE_DIR at it (defaults to ~/Downloads/anantara-extract):
//
//   SOURCE_DIR="C:\\Users\\donat\\Downloads\\anantara-extract" node scripts/upload-anantara.mjs
//
// Requires AWS credentials (same convention as the other upload-* scripts):
//   VITE_AWS_ACCESS_KEY_ID / VITE_AWS_SECRET_ACCESS_KEY (or the AWS_* names)
// in a local .env / .env.local, plus the @aws-sdk/client-s3 package:
//   npm i -D @aws-sdk/client-s3 --legacy-peer-deps
//
// Large renderings are resized + re-encoded with sharp before upload so the
// site stays fast (originals here run up to ~70 MB each).

import {existsSync, mkdirSync, readFileSync} from "node:fs";
import {dirname, join, resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {homedir} from "node:os";
import {execFileSync} from "node:child_process";
import {HeadObjectCommand, ListObjectsV2Command, PutObjectCommand, S3Client} from "@aws-sdk/client-s3";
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

const REGION = process.env.AWS_REGION || process.env.VITE_AWS_REGION || "us-east-1";
const ACCESS_KEY = process.env.AWS_ACCESS_KEY_ID || process.env.VITE_AWS_ACCESS_KEY_ID || "";
const SECRET_KEY = process.env.AWS_SECRET_ACCESS_KEY || process.env.VITE_AWS_SECRET_ACCESS_KEY || "";
const SESSION_TOKEN = process.env.AWS_SESSION_TOKEN || process.env.VITE_AWS_SESSION_TOKEN || undefined;
const BUCKET = process.env.S3_BUCKET || process.env.VITE_S3_BUCKET || "pagina-mama";

const PROJECT_ID = "anantara";
const AREA_ID = "edgewater";
const PREFIX = `assets2/desarrollos/${PROJECT_ID}`;
const GALLERY_PREFIX = `${PREFIX}/image-gallery`;
const PDF_PREFIX = `${PREFIX}/pdfs`;
const THUMB_KEYS = [
    `assets2/areas/${AREA_ID}/${PROJECT_ID}.webp`,
    `assets/areas/${AREA_ID}/${PROJECT_ID}.webp`,
];
const CACHE_DIR = resolve(root, ".tmp-anantara-media-cache");

const SOURCE_DIR = (() => {
    const candidates = [
        process.env.SOURCE_DIR,
        join(homedir(), "Downloads", "anantara-extract"),
        resolve(root, "anantara-extract"),
    ].filter(Boolean);
    return candidates.find((p) => existsSync(p)) || candidates[candidates.length - 1];
})();

const SOURCE_ZIP = (() => {
    const candidates = [
        process.env.SOURCE_ZIP,
        join(homedir(), "Downloads", "anantara-dropbox.zip"),
        join(homedir(), "Downloads", "anantara-dropbox-copy.zip"),
        join(homedir(), "Downloads", "anantara-extract.zip"),
        join(homedir(), "Downloads", "anantara.zip"),
    ].filter(Boolean);
    return candidates.find((p) => existsSync(p)) || candidates[candidates.length - 1];
})();

const BANNER_SRCS = [
    "Renderings/Exterior/Hero.jpg",
    "Renderings/Hero.jpg",
    "Hero.jpg",
];
const THUMB_SRCS = [
    "Renderings/Exterior/Exterior.jpg",
    "Renderings/Exterior/Hero.jpg",
    "Renderings/Building/Hero.jpg",
    "Exterior.jpg",
    "Hero.jpg",
];
const GALLERY_SRCS = [
    ["Renderings/Exterior/Hero.jpg", "Renderings/Hero.jpg", "Hero.jpg"],
    ["Renderings/Exterior/Exterior.jpg", "Exterior.jpg", "Renderings/Building/Hero.jpg"],
    ["Renderings/Amenities/Pool.jpg", "Renderings/Amenities/Lap Pool.jpg", "Pool.jpg"],
    ["Renderings/Amenities/Amenity Deck.jpg", "Amenity Deck.jpg"],
    ["Renderings/Amenities/Lobby.jpg", "Lobby.jpg"],
    ["Renderings/Amenities/Garden West.jpg", "Garden West.jpg"],
    ["Renderings/Exterior/Hummingbird.jpg", "Hummingbird.jpg"],
    ["Renderings/Amenities/Outdoor Amenity Night.jpg", "Outdoor Amenity Night.jpg"],
    ["Renderings/Amenities/Garden Night.jpg", "Garden Night.jpg"],
    ["Renderings/Amenities/Garden North.jpg", "Garden North.jpg"],
    ["Renderings/Exterior/Condo Dropoff.jpg", "Condo Dropoff.jpg"],
    ["Renderings/Amenities/Motor Court.jpg", "Motor Court.jpg"],
];

// PDFs surfaced on the project detail page (factsheet = hoja, floorplans = planos).
const PDF_SRCS = {
    // Keep "hoja" mapped to the most likely sales factsheet style document.
    hoja: [
        "Fact Sheet/Fact Sheet.pdf",
        "Factsheet/Factsheet.pdf",
        "Rack Brochure/Rack Brochure.pdf",
        "Brochure/Brochure.pdf",
    ],
};

if (!ACCESS_KEY || !SECRET_KEY) {
    console.error("Missing AWS credentials (VITE_AWS_ACCESS_KEY_ID / VITE_AWS_SECRET_ACCESS_KEY).");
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

async function upload(buffer, key, contentType) {
    console.log(`   uploading -> ${key} (${buffer.length} bytes)`);
    await s3.send(
        new PutObjectCommand({Bucket: BUCKET, Key: key, Body: buffer, ContentType: contentType})
    );
}

async function headKey(key) {
    const r = await s3.send(new HeadObjectCommand({Bucket: BUCKET, Key: key}));
    return {
        key,
        size: r.ContentLength || 0,
        type: r.ContentType || "",
    };
}

async function listPrefix(prefix) {
    const out = [];
    let token;
    do {
        const r = await s3.send(new ListObjectsV2Command({Bucket: BUCKET, Prefix: prefix, ContinuationToken: token}));
        for (const item of r.Contents || []) out.push({key: item.Key, size: item.Size || 0});
        token = r.IsTruncated ? r.NextContinuationToken : undefined;
    } while (token);
    return out;
}

function errMsg(err) {
    return err?.message || err?.name || String(err);
}

function psQuote(str) {
    return `'${String(str).replace(/'/g, "''")}'`;
}

function extractFromZip(relPath) {
    if (!SOURCE_ZIP || !existsSync(SOURCE_ZIP)) {
        throw new Error(`Source file not found in extracted folder and zip is unavailable: ${relPath}`);
    }

    const normRel = relPath.replace(/\\/g, "/");
    const target = resolve(CACHE_DIR, normRel);
    if (existsSync(target)) return target;
    mkdirSync(dirname(target), {recursive: true});

    const ps = [
        "Add-Type -AssemblyName System.IO.Compression.FileSystem",
        `$zip = ${psQuote(SOURCE_ZIP)}`,
        `$entryPath = ${psQuote(normRel)}`,
        `$target = ${psQuote(target)}`,
        "$z = [System.IO.Compression.ZipFile]::OpenRead($zip)",
        "try {",
        "  $entry = $z.Entries | Where-Object { $_.FullName -eq $entryPath -or $_.FullName.EndsWith('/' + $entryPath) } | Select-Object -First 1",
        "  if (-not $entry) { throw \"Zip entry not found: $entryPath\" }",
        "  $dir = Split-Path -Parent $target",
        "  if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }",
        "  [System.IO.Compression.ZipFileExtensions]::ExtractToFile($entry, $target, $true)",
        "} finally {",
        "  $z.Dispose()",
        "}",
    ].join("; ");

    execFileSync("powershell.exe", ["-NoProfile", "-Command", ps], {stdio: "pipe"});
    return target;
}

function resolveSourceFile(relPath) {
    const local = SOURCE_DIR ? join(SOURCE_DIR, relPath) : null;
    if (local && existsSync(local)) return local;
    return extractFromZip(relPath);
}

function resolveFirstExisting(candidates) {
    for (const relPath of candidates) {
        try {
            const file = resolveSourceFile(relPath);
            if (file && existsSync(file)) return {relPath, file};
        } catch {
            // try next candidate
        }
    }
    return null;
}

async function optimizeJpeg(absPath, maxWidth) {
    return sharp(absPath)
        .rotate()
        .resize({width: maxWidth, withoutEnlargement: true})
        .jpeg({quality: 82, mozjpeg: true})
        .toBuffer();
}

async function main() {
    console.log(`Source : ${SOURCE_DIR}`);
    console.log(`Zip    : ${SOURCE_ZIP || "(not found)"}`);
    console.log(`Target : s3://${BUCKET}/${PREFIX}\n`);

    const uploaded = [];
    const skipped = [];
    // Thumbnail (webp) — used by project cards and the area page.
    try {
        const thumbMatch = resolveFirstExisting(THUMB_SRCS);
        if (!thumbMatch) throw new Error(`No thumbnail source found (${THUMB_SRCS.join(' | ')})`);
        const thumbSrc = thumbMatch.file;
        const buf = await sharp(thumbSrc).rotate().resize({
            width: 1200,
            withoutEnlargement: true
        }).webp({quality: 80}).toBuffer();
        for (const key of THUMB_KEYS) {
            await upload(buf, key, "image/webp");
            uploaded.push(key);
        }
    } catch (err) {
        skipped.push(`Missing thumbnail source: ${THUMB_SRCS.join(' | ')} (${errMsg(err)})`);
    }

    // Banner.
    try {
        const bannerMatch = resolveFirstExisting(BANNER_SRCS);
        if (!bannerMatch) throw new Error(`No banner source found (${BANNER_SRCS.join(' | ')})`);
        const bannerSrc = bannerMatch.file;
        const buf = await optimizeJpeg(bannerSrc, 2560);
        await upload(buf, `${PREFIX}/banner.jpg`, "image/jpeg");
        uploaded.push(`${PREFIX}/banner.jpg`);
    } catch (err) {
        skipped.push(`Missing banner source: ${BANNER_SRCS.join(' | ')} (${errMsg(err)})`);
    }

    // Gallery — image (1).jpg, image (2).jpg, …
    let index = 1;
    for (const group of GALLERY_SRCS) {
        try {
            const match = resolveFirstExisting(group);
            if (!match) throw new Error(`No gallery source found (${group.join(' | ')})`);
            const imageSrc = match.file;
            const buf = await optimizeJpeg(imageSrc, 2400);
            const key = `${GALLERY_PREFIX}/image (${index}).jpg`;
            await upload(buf, key, "image/jpeg");
            uploaded.push(key);
            index += 1;
        } catch (err) {
            skipped.push(`Missing gallery source: ${group.join(' | ')} (${errMsg(err)})`);
            continue;
        }
    }

    // PDFs (uploaded as-is).
    for (const [name, candidates] of Object.entries(PDF_SRCS)) {
        try {
            const match = resolveFirstExisting(candidates);
            if (!match) throw new Error(`No PDF source found (${candidates.join(' | ')})`);
            const pdfSrc = match.file;
            await upload(readFileSync(pdfSrc), `${PDF_PREFIX}/${name}.pdf`, "application/pdf");
            uploaded.push(`${PDF_PREFIX}/${name}.pdf`);
        } catch (err) {
            skipped.push(`Missing PDF source (${name}): ${candidates.join(' | ')} (${errMsg(err)})`);
            continue;
        }
    }

    console.log("Uploaded:");
    for (const key of uploaded) console.log(` - ${key}`);
    if (skipped.length) {
        console.log("\nSkipped:");
        for (const s of skipped) console.log(` - ${s}`);
    }
    console.log(`\nGallery images uploaded: ${uploaded.filter((k) => k.includes("/image-gallery/")).length}`);

    if (uploaded.length) {
        console.log("\nHead verification:");
        for (const key of uploaded) {
            try {
                const meta = await headKey(key);
                console.log(` - ${meta.key} | ${meta.size} bytes | ${meta.type}`);
            } catch (err) {
                console.log(` - ${key} | head failed: ${errMsg(err)}`);
            }
        }

        const devObjects = await listPrefix(`${PREFIX}/`);
        const areaObjectsAssets2 = await listPrefix(`assets2/areas/${AREA_ID}/`);
        const areaObjectsAssets = await listPrefix(`assets/areas/${AREA_ID}/`);
        const projectAreaAssets2 = areaObjectsAssets2.filter((o) => o.key.endsWith(`/${PROJECT_ID}.webp`));
        const projectAreaAssets = areaObjectsAssets.filter((o) => o.key.endsWith(`/${PROJECT_ID}.webp`));

        console.log(`\nList verification (${PREFIX}/):`);
        for (const item of devObjects) console.log(` - ${item.key} | ${item.size} bytes`);

        console.log(`\nList verification (assets2/areas/${AREA_ID}/ filtered to ${PROJECT_ID}):`);
        for (const item of projectAreaAssets2) console.log(` - ${item.key} | ${item.size} bytes`);

        console.log(`\nList verification (assets/areas/${AREA_ID}/ filtered to ${PROJECT_ID}):`);
        for (const item of projectAreaAssets) console.log(` - ${item.key} | ${item.size} bytes`);
    }
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});
