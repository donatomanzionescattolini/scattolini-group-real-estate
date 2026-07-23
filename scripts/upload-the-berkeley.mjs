/**
 * upload-the-berkeley.mjs
 *
 * Downloads official renders from theberkeleypalmbeach.com and Palm Beach
 * area imagery from Wikimedia Commons, then uploads everything to the
 * pagina-mama S3 bucket.
 *
 * S3 paths populated:
 *   assets2/areas/palm-beach/banner.jpg
 *   assets2/areas/palm-beach/thumbnail.webp
 *   assets2/areas/palm-beach/carousel-1.jpg … carousel-5.jpg
 *   assets2/areas/palm-beach/the-berkeley.webp          ← project thumbnail
 *   assets2/desarrollos/the-berkeley/banner.jpg
 *   assets2/desarrollos/the-berkeley/image-gallery/image (1).jpg … image (16).jpg
 *
 * Usage:
 *   node scripts/upload-the-berkeley.mjs
 *
 * Reads credentials from .env.local / .env (VITE_AWS_* keys).
 * Node.js 18+ required (native fetch).
 */

import {existsSync, readFileSync} from "fs";
import {dirname, resolve} from "path";
import {fileURLToPath} from "url";
import {PutObjectCommand, S3Client} from "@aws-sdk/client-s3";

const __dir = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dir, "..");

// ── Load .env.local ──────────────────────────────────────────────────────────
function loadDotEnv(path) {
    if (!existsSync(path)) return;
    for (const line of readFileSync(path, "utf-8").split("\n")) {
        const t = line.trim();
        if (!t || t.startsWith("#")) continue;
        const eq = t.indexOf("=");
        if (eq === -1) continue;
        const key = t.slice(0, eq).trim();
        const val = t.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
        if (!process.env[key]) process.env[key] = val;
    }
}

loadDotEnv(resolve(root, ".env.local"));
loadDotEnv(resolve(root, ".env"));

const REGION = process.env.VITE_AWS_REGION || "us-east-1";
const ACCESS_KEY = process.env.VITE_AWS_ACCESS_KEY_ID || process.env.AWS_ACCESS_KEY_ID || "";
const SECRET_KEY = process.env.VITE_AWS_SECRET_ACCESS_KEY || process.env.AWS_SECRET_ACCESS_KEY || "";
const SESSION_TOKEN = process.env.VITE_AWS_SESSION_TOKEN || process.env.AWS_SESSION_TOKEN || undefined;
const BUCKET = process.env.VITE_S3_BUCKET || "pagina-mama";

if (!ACCESS_KEY || !SECRET_KEY) {
    console.error("❌  Missing AWS credentials — set VITE_AWS_ACCESS_KEY_ID / VITE_AWS_SECRET_ACCESS_KEY in .env.local");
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

// theberkeleypalmbeach.com returns 403 to non-browser user agents.
const BROWSER_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36";

// ── The Berkeley — official renders (verified live on the site) ─────────────
const BERKELEY_BASE = "https://www.theberkeleypalmbeach.com/wp-content/uploads";
const BERKELEY_GALLERY = [
    `${BERKELEY_BASE}/2025/11/Exterior-Hero.jpg`,                                  // 1 — banner
    `${BERKELEY_BASE}/2025/11/Exterior-Hero-Lake-View.jpg`,                        // 2 — thumbnail
    `${BERKELEY_BASE}/2025/10/Final-Exterior-Renderings-7.jpg`,                    // 3
    `${BERKELEY_BASE}/2025/11/Streetscape.jpg`,                                    // 4
    `${BERKELEY_BASE}/2025/10/Lobby.jpg`,                                          // 5
    `${BERKELEY_BASE}/2025/10/Living-Room.jpg`,                                    // 6
    `${BERKELEY_BASE}/2025/10/Kitchen.jpg`,                                        // 7
    `${BERKELEY_BASE}/2025/10/Master-Bedroom.jpg`,                                 // 8
    `${BERKELEY_BASE}/2025/10/Master-Ensuite.jpg`,                                 // 9
    `${BERKELEY_BASE}/2025/11/Terrace.jpg`,                                        // 10
    `${BERKELEY_BASE}/2026/04/Berkeley-Balcony.jpg`,                               // 11
    `${BERKELEY_BASE}/2025/11/Rooftop-Pool.jpg`,                                   // 12
    `${BERKELEY_BASE}/2025/10/7th-Floor-Pool-with-Cabanas.jpg`,                    // 13
    `${BERKELEY_BASE}/2025/10/His-Hers-Spas.jpg`,                                  // 14
    `${BERKELEY_BASE}/2025/10/Rooftop-Indoor-Lounge.jpg`,                          // 15
    `${BERKELEY_BASE}/2025/10/Private-Dining-Room-with-Chefs-Kitchen.jpg`,         // 16
];

// ── Palm Beach area images — confirmed valid on Wikimedia Commons ───────────
const PALM_BEACH_WIKIMEDIA_FILES = [
    "Palm Beach Florida photo by Don Ramey Logan.jpg",
    "PALM BEACH FLORIDA AERIAL 2011.jpg",
    "Worth Avenue Clock Tower Palm Beach Florida.jpg",
    "Worth Avenue in Palm Beach Florida with Chrysler and Bentley.jpg",
    "Worth Avenue in Palm Beach Florida arcade near Via Mizner.jpg",
    "Breakers CIMG0089.JPG",
    "Palm Beach Town Hall.jpg",
];

// ── Wikimedia Commons helpers ────────────────────────────────────────────────
async function resolveWikimediaUrl(fileTitle) {
    const encoded = encodeURIComponent(`File:${fileTitle}`);
    const url = `https://commons.wikimedia.org/w/api.php?action=query&titles=${encoded}&prop=imageinfo&iiprop=url&format=json&origin=*`;
    try {
        const res = await fetch(url, {headers: {"User-Agent": "ScattoliniGroup/1.0 (media upload script)"}});
        const data = await res.json();
        for (const page of Object.values(data?.query?.pages || {})) {
            const imgUrl = page?.imageinfo?.[0]?.url;
            if (imgUrl) return imgUrl;
        }
    } catch (_) { /* ignore */
    }
    return null;
}

// ── Download / upload helpers ────────────────────────────────────────────────
async function download(url) {
    const res = await fetch(url, {
        headers: {
            "User-Agent": BROWSER_UA,
            "Accept": "image/webp,image/jpeg,image/*,*/*",
            "Referer": "https://www.theberkeleypalmbeach.com/",
        },
        redirect: "follow",
    });
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 5000) throw new Error(`Suspiciously small file (${buf.length} B) for ${url}`);
    return buf;
}

async function upload(buffer, key, contentType = "image/jpeg") {
    await s3.send(new PutObjectCommand({
        Bucket: BUCKET,
        Key: key,
        Body: buffer,
        ContentType: contentType,
    }));
}

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

// ── Main ─────────────────────────────────────────────────────────────────────
async function main() {
    console.log(`\n🌴  The Berkeley (Palm Beach) — S3 media upload`);
    console.log(`    Bucket: ${BUCKET}  |  Region: ${REGION}\n`);

    // ── 1. Resolve Palm Beach area imagery from Wikimedia ───────────────────
    console.log("📍  Resolving Wikimedia Commons image URLs…");
    const areaUrls = [];
    for (const title of PALM_BEACH_WIKIMEDIA_FILES) {
        const url = await resolveWikimediaUrl(title);
        if (url) {
            console.log(`    ✅  ${title.slice(0, 60)}`);
            areaUrls.push(url);
        } else {
            console.log(`    ⚠️   Not found: ${title.slice(0, 60)}`);
        }
        await sleep(300); // be polite to Wikimedia
    }
    console.log(`    → ${areaUrls.length} images resolved\n`);

    // ── 2. Palm Beach area S3 targets ────────────────────────────────────────
    if (areaUrls.length === 0) {
        console.log("⚠️   No area images available — skipping area uploads.");
    } else {
        const areaTargets = [
            {key: "assets2/areas/palm-beach/banner.jpg", label: "area banner", ct: "image/jpeg"},
            {key: "assets2/areas/palm-beach/thumbnail.webp", label: "area thumbnail", ct: "image/webp"},
            {key: "assets2/areas/palm-beach/carousel-1.jpg", label: "carousel-1", ct: "image/jpeg"},
            {key: "assets2/areas/palm-beach/carousel-2.jpg", label: "carousel-2", ct: "image/jpeg"},
            {key: "assets2/areas/palm-beach/carousel-3.jpg", label: "carousel-3", ct: "image/jpeg"},
            {key: "assets2/areas/palm-beach/carousel-4.jpg", label: "carousel-4", ct: "image/jpeg"},
            {key: "assets2/areas/palm-beach/carousel-5.jpg", label: "carousel-5", ct: "image/jpeg"},
        ];

        console.log("⬆️   Uploading Palm Beach area images to S3…");
        for (let i = 0; i < areaTargets.length; i++) {
            const t = areaTargets[i];
            const imgUrl = areaUrls[i % areaUrls.length];
            process.stdout.write(`    ${t.label.padEnd(22)} `);
            try {
                await sleep(500); // rate-limit Wikimedia downloads
                const buf = await download(imgUrl);
                await upload(buf, t.key, t.ct);
                console.log(`✅  (${Math.round(buf.length / 1024)} KB)`);
            } catch (e) {
                console.log(`❌  ${e.message}`);
            }
        }
    }

    // ── 3. The Berkeley project images ───────────────────────────────────────
    console.log("\n🏙️   Uploading The Berkeley project images…");

    // Banner (main exterior hero)
    process.stdout.write("    banner.jpg              ");
    try {
        await sleep(500);
        const buf = await download(BERKELEY_GALLERY[0]);
        await upload(buf, "assets2/desarrollos/the-berkeley/banner.jpg");
        console.log(`✅  (${Math.round(buf.length / 1024)} KB)`);
    } catch (e) {
        console.log(`❌  ${e.message}`);
    }

    // Project thumbnail inside area folder (lake-view hero)
    process.stdout.write("    the-berkeley.webp       ");
    try {
        await sleep(500);
        const buf = await download(BERKELEY_GALLERY[1]);
        await upload(buf, "assets2/areas/palm-beach/the-berkeley.webp", "image/webp");
        console.log(`✅  (${Math.round(buf.length / 1024)} KB)`);
    } catch (e) {
        console.log(`❌  ${e.message}`);
    }

    // Gallery
    console.log("\n    Gallery images:");
    for (let i = 0; i < BERKELEY_GALLERY.length; i++) {
        const key = `assets2/desarrollos/the-berkeley/image-gallery/image (${i + 1}).jpg`;
        process.stdout.write(`      image (${i + 1}).jpg`.padEnd(24));
        try {
            await sleep(600);
            const buf = await download(BERKELEY_GALLERY[i]);
            await upload(buf, key);
            console.log(`✅  (${Math.round(buf.length / 1024)} KB)`);
        } catch (e) {
            console.log(`❌  ${e.message}`);
        }
    }

    console.log("\n🎉  Done! Key S3 URLs:");
    console.log(`    https://${BUCKET}.s3.amazonaws.com/assets2/areas/palm-beach/banner.jpg`);
    console.log(`    https://${BUCKET}.s3.amazonaws.com/assets2/areas/palm-beach/thumbnail.webp`);
    console.log(`    https://${BUCKET}.s3.amazonaws.com/assets2/areas/palm-beach/the-berkeley.webp`);
    console.log(`    https://${BUCKET}.s3.amazonaws.com/assets2/desarrollos/the-berkeley/banner.jpg`);
    console.log(`    https://${BUCKET}.s3.amazonaws.com/assets2/desarrollos/the-berkeley/image-gallery/image (1).jpg`);
    console.log(`\n    ▶ Next: node scripts/generate-media-manifest.mjs`);
    console.log(`    🌐 http://localhost:5173/areas/palm-beach`);
    console.log(`    🌐 http://localhost:5173/projects/the-berkeley\n`);
}

main().catch((err) => {
    console.error("Fatal:", err);
    process.exit(1);
});

