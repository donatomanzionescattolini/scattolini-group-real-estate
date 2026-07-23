/* eslint-env node */
/**
 * upload-sothebys-media.mjs
 * --------------------------------------------------------------------------
 * Sources high-resolution development imagery from ONE Sotheby's International
 * Realty (onesothebysrealty.com/our-developments/{slug}) and uploads it to S3,
 * REPLACING existing banner/gallery/thumbnail for matched projects.
 *
 * Uses a CURATED project-id -> sothebys-slug map (verified by hand) so we never
 * attach the wrong development's photos.
 *
 * Per development the page also contains a "related developments" carousel and
 * agent headshots; those are filtered out by (a) restricting to the dev's own
 * numbered CloudFront folder (derived from og:image) and (b) name-token match.
 *
 * Usage:
 *   node scripts/upload-sothebys-media.mjs --dry-run          # inspect, no upload
 *   node scripts/upload-sothebys-media.mjs --upload
 *   node scripts/upload-sothebys-media.mjs --upload --ids=ziggurat-coconut-grove-miami
 */
import {existsSync, mkdirSync, readFileSync, writeFileSync} from "node:fs";
import {dirname, resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {DeleteObjectCommand, PutObjectCommand, S3Client} from "@aws-sdk/client-s3";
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

const args = process.argv.slice(2);
const DRY_RUN = !args.includes("--upload");
const idsArg = args.find((a) => a.startsWith("--ids="));
const ONLY = idsArg ? idsArg.slice("--ids=".length).split(",").map((s) => s.trim()).filter(Boolean) : null;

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

/** CURATED project-id -> Sotheby's development slug (verified). */
const SOTHEBYS = {
    "rivage-bal-harbour": "rivage-bal-harbour",
    "the-residences-at-mandarin-oriental": "mandarin-oriental",
    "gale-hotel-and-residences": "gale-miami-hotel-and-residences",
    "the-rider-residences": "the-rider-wynwood",
    "oasis-hallandale": "oasis-hallandale",
    "okan-tower": "okan-tower",
    "tigertail-mr-c-residences": "mr-c-residences",
    "mr-c-residences-coconut-grove": "mr-c-residences",
    "alhambra-parc": "alhambra-parc",
    "arbor-coconut-grove": "arbor-coconut-grove",
    "surf-row-residences": "surf-row-residences",
    "the-lincoln-coconut-grove": "the-lincoln-at-coconut-grove",
    "continuum-club-and-residences": "continuum-club-residences",
    "la-mare-regency": "la-mare",
    "la-baia-south": "la-baia",
    "the-standard-residences-brickell": "the-standard-residences-brickell",
    "ziggurat-coconut-grove-miami": "ziggurat",
    "ponce-park-residences": "ponce-park-residences",
    "9900-west": "9900-west",
    "shore-club-private-residences": "shore-club-resort-residences-auberge-resorts-collection",
    "four-seasons-private-residences-coconut-grove": "four-seasons-residences-coconut-grove",
    "six-fisher-island": "fisher-island",
    "pagani-north-bay-village": "pagani-residences",
    "alana-bay-harbor-islands": "alana",
};

/* parse id -> areaId from projects.ts */
const projectsTs = readFileSync(resolve(root, "src", "data", "projects.ts"), "utf-8");
const AREA_OF = {};
for (const m of projectsTs.matchAll(/\{ id: '([^']+)', name: '([^']+)',[^]*?areaId: '([^']+)'/g)) AREA_OF[m[1]] = m[3];

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchLive(url) {
    for (let attempt = 1; attempt <= 3; attempt += 1) {
        try {
            const r = await fetch(url, {
                headers: {
                    "User-Agent": UA,
                    Accept: "text/html,application/xhtml+xml,*/*",
                    "Accept-Language": "en-US,en;q=0.9"
                }, redirect: "follow"
            });
            if (r.ok) return await r.text();
            if (r.status === 404) return null; // delisted — go to Wayback
        } catch { /* retry */
        }
        await sleep(500 * attempt);
    }
    return null;
}

async function fetchWayback(url) {
    // Resolve a snapshot timestamp via CDX (preferred) or the availability API.
    async function snapshot() {
        for (let a = 1; a <= 3; a += 1) {
            try {
                const cdx = `http://web.archive.org/cdx/search/cdx?url=${encodeURIComponent(url)}&output=json&filter=statuscode:200&collapse=digest&limit=-3`;
                const rows = await (await fetch(cdx)).json();
                if (rows && rows.length >= 2) {
                    const last = rows[rows.length - 1];
                    return {ts: last[1], original: last[2]};
                }
            } catch { /* retry */
            }
            try {
                const av = await (await fetch(`https://archive.org/wayback/available?url=${encodeURIComponent(url)}`)).json();
                const c = av?.archived_snapshots?.closest;
                if (c?.timestamp && c?.url) return {
                    ts: c.timestamp,
                    original: c.url.replace(/^https?:\/\/web\.archive\.org\/web\/\d+\w*\//, "")
                };
            } catch { /* retry */
            }
            await sleep(800 * a);
        }
        return null;
    }

    const snap = await snapshot();
    if (!snap) return null;
    for (let a = 1; a <= 3; a += 1) {
        try {
            const r = await fetch(`http://web.archive.org/web/${snap.ts}id_/${snap.original}`, {headers: {"User-Agent": UA}});
            if (r.ok) return await r.text();
        } catch { /* retry */
        }
        await sleep(800 * a);
    }
    return null;
}

/** Live page first; if delisted (404), fall back to the latest Wayback snapshot. */
async function getText(url) {
    const live = await fetchLive(url);
    if (live) return {html: live, via: "live"};
    const arch = await fetchWayback(url);
    if (arch) return {html: arch, via: "wayback"};
    throw new Error("unavailable (live 404 + no archive)");
}

async function getBuf(url) {
    const r = await fetch(url, {headers: {"User-Agent": UA, Accept: "image/*,*/*"}, redirect: "follow"});
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return Buffer.from(await r.arrayBuffer());
}

const meta = async (b) => {
    try {
        return await sharp(b).metadata();
    } catch {
        return null;
    }
};

function metaTag(html, prop) {
    const t = html.match(new RegExp(`<meta[^>]+property=["']${prop}["'][^>]*>`, "i"))?.[0];
    return t ? t.match(/content=["']([^"']+)["']/i)?.[1] : null;
}

function allImages(html) {
    const s = new Set();
    for (const m of html.matchAll(/(?:src|data-src|data-lazy-src|data-original)=["']([^"']+)["']/gi)) s.add(m[1]);
    for (const m of html.matchAll(/srcset=["']([^"']+)["']/gi)) for (const p of m[1].split(",")) s.add(p.trim().split(/\s+/)[0]);
    for (const m of html.matchAll(/background-image:\s*url\((['"]?)([^'")]+)\1\)/gi)) s.add(m[2]);
    return [...s].map((u) => (u.startsWith("//") ? "https:" + u : u)).filter((u) => /^https?:\/\//.test(u) && /\.(jpe?g|png|webp|avif)(\?|$)/i.test(u));
}

/** Returns ordered list of this development's own image URLs (hero first). */
function devImages(html, slug) {
    const og = metaTag(html, "og:image");
    const ogAbs = og ? (og.startsWith("//") ? "https:" + og : og) : null;
    const folder = ogAbs?.match(/\/9823\/(\d+)\//)?.[1];
    const nameToks = slug.split("-").filter((w) => w.length >= 4 && !["miami", "beach", "residences", "residence", "collection", "resorts", "resort", "brickell", "coconut", "grove", "fort", "lauderdale", "palm", "wynwood", "hallandale", "sunny", "isles", "bal", "harbour", "south", "north"].includes(w));
    const all = allImages(html);
    const keep = all.filter((u) => {
        const dec = decodeURIComponent(u).toLowerCase();
        if (/usmimagecatalogue|\/9823\/299972\/|logo|favicon|sprite|icon|placeholder|agent|headshot|app-?store|play-?store/.test(dec)) return false;
        if (folder && u.includes(`/9823/${folder}/`)) return true;
        if (nameToks.length && nameToks.every((t) => dec.includes(t))) return true;
        return false;
    });
    const ordered = [];
    const seen = new Set();
    for (const u of [ogAbs, ...keep]) {
        if (u && !seen.has(u)) {
            seen.add(u);
            ordered.push(u);
        }
    }
    return ordered;
}

const buildJpeg = (b, w) => sharp(b).rotate().resize({width: w, withoutEnlargement: true}).jpeg({
    quality: 84,
    mozjpeg: true
}).toBuffer();
const buildThumb = (b) => sharp(b).rotate().resize({
    width: 1200,
    height: 900,
    fit: "cover",
    position: "attention",
    withoutEnlargement: true
}).webp({quality: 82}).toBuffer();

async function put(buf, key, type) {
    if (DRY_RUN) return;
    await s3.send(new PutObjectCommand({Bucket: BUCKET, Key: key, Body: buf, ContentType: type}));
}

async function del(key) {
    if (DRY_RUN) return;
    try {
        await s3.send(new DeleteObjectCommand({Bucket: BUCKET, Key: key}));
    } catch { /* ignore */
    }
}

async function main() {
    let ids = Object.keys(SOTHEBYS);
    if (ONLY) ids = ids.filter((i) => ONLY.includes(i));
    console.log(`Mode: ${DRY_RUN ? "DRY-RUN" : "UPLOAD"} | projects: ${ids.length}\n`);
    const report = [];

    for (let i = 0; i < ids.length; i += 1) {
        const id = ids[i];
        const slug = SOTHEBYS[id];
        const areaId = AREA_OF[id];
        process.stdout.write(`[${i + 1}/${ids.length}] ${id}  <-  ${slug}\n`);
        if (!areaId) {
            console.log("  !! not found in projects.ts, skipping");
            report.push({id, status: "no-area"});
            continue;
        }
        await sleep(400); // gentle pacing to avoid bot throttling
        try {
            const {html, via} = await getText(`https://www.onesothebysrealty.com/our-developments/${slug}/`);
            const urls = devImages(html, slug);
            const good = [];
            for (const u of urls) {
                if (good.length >= 8) break;
                try {
                    const buf = await getBuf(u);
                    const md = await meta(buf);
                    const w = md?.width || 0;
                    if (w >= 1000 || (good.length === 0 && w >= 600)) good.push({u, buf, w});
                } catch { /* skip */
                }
            }
            console.log(`   via=${via} found=${urls.length} usable=${good.length}`);
            for (const g of good.slice(0, 3)) console.log(`     ${g.w}px  ${decodeURIComponent(g.u).split("/").pop().slice(0, 70)}`);
            if (good.length === 0) {
                report.push({id, slug, via, status: "no-images"});
                continue;
            }

            good.sort((a, b) => (b.w || 0) - (a.w || 0));
            const hero = good[0];
            const prefix = `assets2/desarrollos/${id}`;
            await put(await buildJpeg(hero.buf, 2560), `${prefix}/banner.jpg`, "image/jpeg");
            await put(await buildThumb(hero.buf), `assets2/areas/${areaId}/${id}.webp`, "image/webp");
            let n = 0;
            for (const g of good) {
                n += 1;
                await put(await buildJpeg(g.buf, 2200), `${prefix}/image-gallery/image (${n}).jpg`, "image/jpeg");
            }
            // remove any stale higher-numbered gallery images from prior runs
            for (let k = n + 1; k <= 12; k += 1) await del(`${prefix}/image-gallery/image (${k}).jpg`);
            console.log(`   ${DRY_RUN ? "[dry-run] would upload" : "uploaded"} banner + ${n} gallery + thumb`);
            report.push({id, slug, via, status: "ok", images: good.length});
        } catch (e) {
            console.log(`   ERR ${e.message}`);
            report.push({id, slug, status: "error", error: e.message});
        }
    }
    const outDir = resolve(root, "scripts", "_out");
    mkdirSync(outDir, {recursive: true});
    writeFileSync(resolve(outDir, "sothebys-report.json"), JSON.stringify(report, null, 2));
    const ok = report.filter((r) => r.status === "ok").length;
    console.log(`\nDone. ok=${ok}/${report.length}.`);
}

main().catch((e) => {
    console.error(e);
    process.exit(1);
});

