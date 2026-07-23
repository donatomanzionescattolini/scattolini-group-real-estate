/* eslint-env node */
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

const PROJECT_ID = "619-brickell";
const AREA_ID = "brickell";
const PREFIX = `assets2/desarrollos/${PROJECT_ID}`;
const GALLERY_PREFIX = `${PREFIX}/image-gallery`;
const PDF_PREFIX = `${PREFIX}/pdfs`;
const THUMB_KEYS = [
    `assets2/areas/${AREA_ID}/${PROJECT_ID}.webp`,
    `assets/areas/${AREA_ID}/${PROJECT_ID}.webp`,
];
const CACHE_DIR = resolve(root, ".tmp-619-media-cache");

const SOURCE_DIR = (() => {
    const candidates = [
        process.env.SOURCE_DIR,
        join(homedir(), "Downloads", "619-brickell"),
        resolve(root, "619-brickell"),
    ].filter(Boolean);
    return candidates.find((p) => existsSync(p)) || candidates[0];
})();

const SOURCE_ZIP = (() => {
    const candidates = [
        process.env.SOURCE_ZIP,
        join(homedir(), "Downloads", "619-brickell-dropbox.zip"),
        join(homedir(), "Downloads", "619-brickell-dropbox-copy.zip"),
    ].filter(Boolean);
    return candidates.find((p) => existsSync(p)) || candidates[0];
})();

const BANNER_SRC = "Renderings/Building/Hero.jpg";
const THUMB_SRC = "Renderings/Building/Hero.jpg";
const GALLERY_SRCS = [
    "Renderings/Building/Hero.jpg",
    "Renderings/Building/Boardwalk.jpg",
    "Renderings/Building/Building Up.jpg",
    "Renderings/Amenities/Lobby.jpg",
    "Renderings/Amenities/Pool Deck 2.jpg",
    "Renderings/Amenities/Pool Deck 3.jpg",
    "Renderings/Amenities/Nobu Cafe.jpg",
    "Renderings/Amenities/Nobu Cafe 2.jpg",
    "Renderings/Amenities/Fitness Center.jpg",
    "Renderings/Amenities/Owners Lounge.jpg",
    "Renderings/Interior/LivingRoom.jpg",
    "Renderings/Interior/Kitchen.jpg",
    "Renderings/Interior/Primary Bedroom.jpg",
    "Renderings/Interior/Terrace.jpg",
];

// Preference policy: unbranded first, then any available file. Spanish wins when present.
const PDF_SRCS = {
    brochure: [
        "Eblast/Intro Eblast Unbranded.pdf",
        "Purchaser Guide/Purchaser Guide.pdf",
        "Eblast/Intro Eblast Branded.pdf",
    ],
    hoja: [
        "brochure.pdf",
        "Eblast/Intro Eblast Unbranded.pdf",
        "Views/619 Brickell - Views.pdf",
        "Purchaser Guide/Purchaser Guide.pdf",
    ],
    planos: [
        "Floorplans/4.Floorplates Collections & Amenities .pdf",
        "Floorplans/1.Collection Floor Plates/619 Brickell Floorplates.pdf",
        "Floorplans/3.Amenities Floorplans/619 Brickell Amenities Floorplans.pdf",
        "Floorplans/2.Unit Floorplans/Individual FP/Collection 1/Collection 1 Key Plan/Collection 1.pdf",
    ],
};

function parseIni(text) {
    const out = {};
    let section = null;
    for (const rawLine of text.split(/\r?\n/)) {
        const line = rawLine.trim();
        if (!line || line.startsWith("#") || line.startsWith(";")) continue;
        const sec = line.match(/^\[(.+)]$/);
        if (sec) {
            section = sec[1].trim();
            out[section] = out[section] || {};
            continue;
        }
        const eqIdx = line.indexOf("=");
        if (!section || eqIdx === -1) continue;
        out[section][line.slice(0, eqIdx).trim()] = line.slice(eqIdx + 1).trim();
    }
    return out;
}

function loadAwsCredentials() {
    const envAccess = process.env.AWS_ACCESS_KEY_ID || process.env.VITE_AWS_ACCESS_KEY_ID || "";
    const envSecret = process.env.AWS_SECRET_ACCESS_KEY || process.env.VITE_AWS_SECRET_ACCESS_KEY || "";
    const envSession = process.env.AWS_SESSION_TOKEN || process.env.VITE_AWS_SESSION_TOKEN || undefined;
    if (envAccess && envSecret) {
        return {
            credentials: {
                accessKeyId: envAccess,
                secretAccessKey: envSecret,
                ...(envSession ? {sessionToken: envSession} : {}),
            },
            source: "env-vars",
            profile: null,
        };
    }

    const credPath = join(homedir(), ".aws", "credentials");
    if (!existsSync(credPath)) return {credentials: null, source: "none", profile: null};

    const ini = parseIni(readFileSync(credPath, "utf-8"));
    const available = Object.keys(ini);
    const candidates = [process.env.AWS_PROFILE, "default", available[0]].filter(Boolean);
    for (const profile of candidates) {
        const section = ini[profile];
        if (!section?.aws_access_key_id || !section?.aws_secret_access_key) continue;
        return {
            credentials: {
                accessKeyId: section.aws_access_key_id,
                secretAccessKey: section.aws_secret_access_key,
                ...(section.aws_session_token ? {sessionToken: section.aws_session_token} : {}),
            },
            source: "shared-credentials-file",
            profile,
        };
    }

    return {credentials: null, source: "none", profile: null};
}

function psQuote(str) {
    return `'${String(str).replace(/'/g, "''")}'`;
}

function extractFromZip(relPath) {
    if (!SOURCE_ZIP || !existsSync(SOURCE_ZIP)) {
        throw new Error(`Source file not found in extracted folder and zip is unavailable: ${relPath}`);
    }

    const target = resolve(CACHE_DIR, relPath.replace(/[\\/]/g, "/"));
    if (existsSync(target)) return target;
    mkdirSync(dirname(target), {recursive: true});

    const ps = [
        "Add-Type -AssemblyName System.IO.Compression.FileSystem",
        `$zip = ${psQuote(SOURCE_ZIP)}`,
        `$entryPath = ${psQuote(relPath.replace(/\\/g, "/"))}`,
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
            // keep trying candidates
        }

        const rootLocal = resolve(root, relPath);
        if (existsSync(rootLocal)) return {relPath: `root:${relPath}`, file: rootLocal};

        const downloadsLocal = resolve(homedir(), "Downloads", relPath);
        if (existsSync(downloadsLocal)) return {relPath: `downloads:${relPath}`, file: downloadsLocal};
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

async function optimizeWebp(absPath, width, height) {
    return sharp(absPath)
        .rotate()
        .resize({width, height, fit: "cover", position: "attention", withoutEnlargement: true})
        .webp({quality: 80})
        .toBuffer();
}

const REGION = process.env.AWS_REGION || process.env.VITE_AWS_REGION || "us-east-1";
const BUCKET = process.env.S3_BUCKET || process.env.VITE_S3_BUCKET || "pagina-mama";
const aws = loadAwsCredentials();

if (!aws.credentials) {
    console.error("Missing usable AWS credentials. Env vars are absent and no readable shared credential profile was found.");
    process.exit(1);
}

const s3 = new S3Client({region: REGION, credentials: aws.credentials});

async function upload(buffer, key, contentType) {
    console.log(`   uploading -> ${key} (${buffer.length} bytes)`);
    await s3.send(new PutObjectCommand({Bucket: BUCKET, Key: key, Body: buffer, ContentType: contentType}));
}

async function headKey(key) {
    const r = await s3.send(new HeadObjectCommand({Bucket: BUCKET, Key: key}));
    return {key, size: r.ContentLength || 0, type: r.ContentType || ""};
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

async function main() {
    console.log(`Project : ${PROJECT_ID}`);
    console.log(`Area    : ${AREA_ID}`);
    console.log(`Bucket  : ${BUCKET}`);
    console.log(`Region  : ${REGION}`);
    console.log(`Source  : ${SOURCE_DIR || "(not found)"}`);
    console.log(`Zip     : ${SOURCE_ZIP || "(not found)"}`);
    console.log(`AWS     : ${aws.source}${aws.profile ? ` (${aws.profile})` : ""}`);
    console.log(`Target  : s3://${BUCKET}/${PREFIX}\n`);

    const uploaded = [];
    const skipped = [];

    try {
        console.log(`\n[1/4] Thumbnail: ${THUMB_SRC}`);
        const src = resolveSourceFile(THUMB_SRC);
        const buf = await optimizeWebp(src, 1200, 900);
        for (const key of THUMB_KEYS) {
            await upload(buf, key, "image/webp");
            uploaded.push(key);
        }
    } catch (err) {
        skipped.push(`Thumbnail failed (${THUMB_SRC}): ${errMsg(err)}`);
    }

    try {
        console.log(`\n[2/4] Banner: ${BANNER_SRC}`);
        const src = resolveSourceFile(BANNER_SRC);
        const buf = await optimizeJpeg(src, 2560);
        await upload(buf, `${PREFIX}/banner.jpg`, "image/jpeg");
        uploaded.push(`${PREFIX}/banner.jpg`);
    } catch (err) {
        skipped.push(`Banner failed (${BANNER_SRC}): ${errMsg(err)}`);
    }

    let index = 1;
    for (const rel of GALLERY_SRCS) {
        try {
            console.log(`\n[3/4] Gallery ${index}: ${rel}`);
            const src = resolveSourceFile(rel);
            const buf = await optimizeJpeg(src, 2400);
            const key = `${GALLERY_PREFIX}/image (${index}).jpg`;
            await upload(buf, key, "image/jpeg");
            uploaded.push(key);
            index += 1;
        } catch (err) {
            skipped.push(`Gallery failed (${rel}): ${errMsg(err)}`);
        }
    }

    for (const [name, candidates] of Object.entries(PDF_SRCS)) {
        try {
            const match = resolveFirstExisting(candidates);
            if (!match) {
                skipped.push(`PDF failed (${name}): no candidates found`);
                continue;
            }
            console.log(`\n[4/4] PDF ${name}: ${match.relPath}`);
            await upload(readFileSync(match.file), `${PDF_PREFIX}/${name}.pdf`, "application/pdf");
            uploaded.push(`${PDF_PREFIX}/${name}.pdf`);
        } catch (err) {
            skipped.push(`PDF failed (${name}): ${errMsg(err)}`);
        }
    }

    console.log("Uploaded:");
    for (const key of uploaded) console.log(` - ${key}`);

    if (skipped.length) {
        console.log("\nSkipped:");
        for (const msg of skipped) console.log(` - ${msg}`);
    }

    if (uploaded.length) {
        console.log("\nHead verification:");
        for (const key of uploaded) {
            const meta = await headKey(key);
            console.log(` - ${meta.key} | ${meta.size} bytes | ${meta.type}`);
        }

        const devObjects = await listPrefix(`${PREFIX}/`);
        console.log(`\nList verification (${PREFIX}/):`);
        for (const item of devObjects) console.log(` - ${item.key} | ${item.size} bytes`);
    }

    console.log(`\nGallery images uploaded: ${uploaded.filter((k) => k.includes('/image-gallery/')).length}`);
}

main().catch((err) => {
    console.error(`${err?.name || "Error"}: ${errMsg(err)}`);
    process.exit(1);
});

