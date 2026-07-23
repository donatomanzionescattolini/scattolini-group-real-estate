/* eslint-env node */
/**
 * upload-estates-turnberry.mjs
 * --------------------------------------------------------------------------
 * Uploads media for the Estates by Turnberry (Davie) launch:
 *
 *   assets2/desarrollos/estates-by-turnberry/banner.jpg
 *   assets2/desarrollos/estates-by-turnberry/image-gallery/image (N).jpg
 *   assets2/areas/davie/{thumbnail,banner}.webp + carousel-N.webp
 *   assets2/areas/davie/estates-by-turnberry.webp        (project thumb)
 *   assets2/areas/miami-lakes/{thumbnail,banner}.webp + carousel-N.webp
 *
 * Sources: official project sites (cchomes.com, turnberry.com CDN) and
 * Wikimedia Commons town photography for the two new areas.
 *
 * Usage:
 *   node scripts/upload-estates-turnberry.mjs --dry-run
 *   node scripts/upload-estates-turnberry.mjs --upload
 */
import {existsSync, mkdirSync, readFileSync, writeFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {dirname, resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {PutObjectCommand, S3Client} from "@aws-sdk/client-s3";
import sharp from "sharp";

const __dir = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dir, "..");

function loadDotEnv(p) {
    if (!existsSync(p)) return;
    for (const line of readFileSync(p, "utf-8").split(/\r?\n/)) {
        const t = line.trim();
        if (!t || t.startsWith("#")) continue;
        const i = t.indexOf("=");
        if (i === -1) continue;
        const k = t.slice(0, i).trim();
        const v = t.slice(i + 1).trim().replace(/^['"]|['"]$/g, "");
        if (!process.env[k]) process.env[k] = v;
    }
}

loadDotEnv(resolve(root, ".env.local"));
loadDotEnv(resolve(root, ".env"));

const DRY_RUN = !process.argv.includes("--upload");
const REGION = process.env.AWS_REGION || process.env.VITE_AWS_REGION || "us-east-1";
const ACCESS_KEY = process.env.AWS_ACCESS_KEY_ID || process.env.VITE_AWS_ACCESS_KEY_ID || "";
const SECRET_KEY = process.env.AWS_SECRET_ACCESS_KEY || process.env.VITE_AWS_SECRET_ACCESS_KEY || "";
const BUCKET = process.env.S3_BUCKET || process.env.VITE_S3_BUCKET || "pagina-mama";
const s3 = !DRY_RUN ? new S3Client({
    region: REGION,
    credentials: {accessKeyId: ACCESS_KEY, secretAccessKey: SECRET_KEY}
}) : null;
if (!DRY_RUN && (!ACCESS_KEY || !SECRET_KEY)) {
    console.error("Missing AWS credentials.");
    process.exit(1);
}

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36";
const CACHE = resolve(root, ".tmp-ebt-media-cache");
mkdirSync(CACHE, {recursive: true});

async function getBuf(url) {
    const cacheFile = resolve(CACHE, createHash("md5").update(url).digest("hex"));
    if (existsSync(cacheFile)) return readFileSync(cacheFile);
    for (let a = 1; a <= 6; a += 1) {
        try {
            // Wikimedia requires a descriptive UA for programmatic access (429s otherwise)
            const ua = /wikimedia\.org/i.test(url) ? "ScattoliniGroupMediaBot/1.0 (real-estate site media pipeline)" : UA;
            const r = await fetch(url, {headers: {"User-Agent": ua, Accept: "image/*,*/*"}, redirect: "follow"});
            if (r.ok) {
                const buf = Buffer.from(await r.arrayBuffer());
                writeFileSync(cacheFile, buf);
                return buf;
            }
            console.log(`  HTTP ${r.status} (attempt ${a}) ${url}`);
            if (r.status === 429) await new Promise((res) => setTimeout(res, 30000));
        } catch { /* retry */
        }
        await new Promise((res) => setTimeout(res, 3000 * a));
    }
    throw new Error(`fetch failed: ${url}`);
}

const jpg = (b, w) => sharp(b).rotate().resize({width: w, withoutEnlargement: true}).jpeg({quality: 82}).toBuffer();
const webp = (b, w) => sharp(b).rotate().resize({width: w, withoutEnlargement: true}).webp({quality: 82}).toBuffer();
const thumb = (b) => sharp(b).rotate().resize({
    width: 1200,
    height: 900,
    fit: "cover",
    position: "attention",
    withoutEnlargement: true
}).webp({quality: 82}).toBuffer();

async function put(buf, key, type) {
    console.log(`${DRY_RUN ? "[dry-run] " : ""}put ${key} (${(buf.length / 1024).toFixed(0)} KB)`);
    if (DRY_RUN) return;
    await s3.send(new PutObjectCommand({Bucket: BUCKET, Key: key, Body: buf, ContentType: type}));
}

// ---------------------------------------------------------------------------
// Estates by Turnberry — official renders (turnberry.com Sanity CDN + cchomes.com)
const PROJECT_ID = "estates-by-turnberry";
const PROJECT_BANNER = "https://cdn.sanity.io/images/nxeo64tk/production/860ea866901941a692816fd574eb549e88045ae8-8192x5464.jpg";
const PROJECT_GALLERY = [
    "https://cdn.sanity.io/images/nxeo64tk/production/508d5a97a4842c5243c0cd73ed91374764915aaa-1920x1113.jpg",
    "https://cdn.sanity.io/images/nxeo64tk/production/a1295b9be53130fefa070aea29f547cee59912a3-1920x1281.jpg",
    "https://cdn.sanity.io/images/nxeo64tk/production/0613da5170b79a8cf1c48d29d063cb42c51a8413-4000x2995.jpg",
    "https://cdn.sanity.io/images/nxeo64tk/production/1fb0ba0368a77da78547a9ff5eddf80d0334f6d1-3500x1977.jpg",
    "https://www.cchomes.com/wp-content/uploads/2025/10/04-Turnberry-Clubhouse-Pool-View-R01-Beige-1-2048x1152.jpg",
    "https://www.cchomes.com/wp-content/uploads/2025/10/Grand-entrance-2048x1150.jpg",
    "https://www.cchomes.com/wp-content/uploads/2025/10/6-1-2048x1364.jpg",
    "https://www.cchomes.com/wp-content/uploads/2025/10/Gatehouse-Entrance-Road-2048x1149.jpg",
    "https://www.cchomes.com/wp-content/uploads/2025/10/Kinship-Kitchen-Preliminary-1-2048x1366.jpg",
    "https://www.cchomes.com/wp-content/uploads/2024/07/Estates-by-Turnberry.jpg",
];
// Gatehouse render → project thumbnail on the Davie area page
const PROJECT_THUMB = "https://www.cchomes.com/wp-content/uploads/2025/10/Gatehouse-Entrance-Road-2048x1149.jpg";

// Wikimedia Commons files via width-limited thumbnails (full originals get 429-throttled)
const wm = (name) => `https://commons.wikimedia.org/wiki/Special:FilePath/${name}?width=2560`;

// Davie — project renders (community is in Davie) + Wikimedia Commons town photos
const DAVIE = {
    banner: "https://cdn.sanity.io/images/nxeo64tk/production/0613da5170b79a8cf1c48d29d063cb42c51a8413-4000x2995.jpg",
    thumbnail: "https://cdn.sanity.io/images/nxeo64tk/production/1fb0ba0368a77da78547a9ff5eddf80d0334f6d1-3500x1977.jpg",
    carousel: [
        "https://cdn.sanity.io/images/nxeo64tk/production/1fb0ba0368a77da78547a9ff5eddf80d0334f6d1-3500x1977.jpg",
        "https://cdn.sanity.io/images/nxeo64tk/production/508d5a97a4842c5243c0cd73ed91374764915aaa-1920x1113.jpg",
        wm("Davie,_FL.jpg"),
        wm("Town_Hall_(Davie,_Florida).jpg"),
        wm("Davie_FL_Davie_School_museum01.jpg"),
        "https://www.cchomes.com/wp-content/uploads/2025/10/Grand-entrance-2048x1150.jpg",
    ],
};

// Miami Lakes — Wikimedia Commons town photography
const MIAMI_LAKES = {
    banner: wm("Miami_Lakes_Drive_Entrance_Feature.jpg"),
    thumbnail: wm("Miami_Lakes_Veterans_Park.jpg"),
    carousel: [
        wm("Miami_Lakes_Drive_Entrance_Feature.jpg"),
        wm("Miami_Lakes_Veterans_Park.jpg"),
        wm("Town_Hall_of_Miami_Lakes.jpg"),
        wm("Christ_the_Saviour_Orthodox_Cathedral_-_Miami_Lakes,_Florida.JPG"),
    ],
};

async function uploadArea(areaId, cfg) {
    console.log(`\n--- area: ${areaId}`);
    const bannerBuf = await getBuf(cfg.banner);
    await put(await webp(bannerBuf, 2560), `assets2/areas/${areaId}/banner.webp`, "image/webp");
    const thumbBuf = await getBuf(cfg.thumbnail);
    await put(await thumb(thumbBuf), `assets2/areas/${areaId}/thumbnail.webp`, "image/webp");
    let n = 0;
    for (const u of cfg.carousel) {
        n += 1;
        const buf = await getBuf(u);
        await put(await webp(buf, 2000), `assets2/areas/${areaId}/carousel-${n}.webp`, "image/webp");
    }
}

async function main() {
    console.log(`Mode: ${DRY_RUN ? "DRY-RUN" : "UPLOAD"} | bucket: ${BUCKET}`);

    console.log(`\n--- project: ${PROJECT_ID}`);
    const bannerBuf = await getBuf(PROJECT_BANNER);
    await put(await jpg(bannerBuf, 2560), `assets2/desarrollos/${PROJECT_ID}/banner.jpg`, "image/jpeg");
    let n = 0;
    for (const u of PROJECT_GALLERY) {
        n += 1;
        const buf = await getBuf(u);
        await put(await jpg(buf, 2200), `assets2/desarrollos/${PROJECT_ID}/image-gallery/image (${n}).jpg`, "image/jpeg");
    }
    const projThumbBuf = await getBuf(PROJECT_THUMB);
    await put(await thumb(projThumbBuf), `assets2/areas/davie/${PROJECT_ID}.webp`, "image/webp");

    await uploadArea("davie", DAVIE);
    await uploadArea("miami-lakes", MIAMI_LAKES);

    console.log("\nDone.");
}

main().catch((e) => {
    console.error(e);
    process.exit(1);
});
