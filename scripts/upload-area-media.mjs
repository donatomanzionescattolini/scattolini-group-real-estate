/* eslint-env node */
/**
 * upload-area-media.mjs
 * --------------------------------------------------------------------------
 * Builds AREA-level media (thumbnail / banner / carousel) for the newly-added
 * areas by aggregating imagery from each area's own projects' OFFICIAL websites,
 * then uploads to S3 per the conventions in src/data/areas.ts:
 *
 *   assets2/areas/{areaId}/thumbnail.webp
 *   assets2/areas/{areaId}/banner.webp
 *   assets2/areas/{areaId}/carousel-{N}.webp
 *
 * Usage:
 *   node scripts/upload-area-media.mjs --dry-run
 *   node scripts/upload-area-media.mjs --upload
 *   node scripts/upload-area-media.mjs --upload --areas=fisher-island,south-beach
 */
import {existsSync, mkdirSync, readFileSync, writeFileSync} from "node:fs";
import {dirname, resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {PutObjectCommand, S3Client} from "@aws-sdk/client-s3";
import sharp from "sharp";

const __dir = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dir, "..");

function loadDotEnv(path) {
    if (!existsSync(path)) return;
    for (const line of readFileSync(path, "utf-8").split(/\r?\n/)) {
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
const areasArg = args.find((a) => a.startsWith("--areas="));
const ONLY_AREAS = areasArg ? areasArg.slice("--areas=".length).split(",").map((s) => s.trim()).filter(Boolean) : null;

const REGION = process.env.AWS_REGION || process.env.VITE_AWS_REGION || "us-east-1";
const ACCESS_KEY = process.env.AWS_ACCESS_KEY_ID || process.env.VITE_AWS_ACCESS_KEY_ID || "";
const SECRET_KEY = process.env.AWS_SECRET_ACCESS_KEY || process.env.VITE_AWS_SECRET_ACCESS_KEY || "";
const SESSION_TOKEN = process.env.AWS_SESSION_TOKEN || process.env.VITE_AWS_SESSION_TOKEN || undefined;
const BUCKET = process.env.S3_BUCKET || process.env.VITE_S3_BUCKET || "pagina-mama";

const s3 = !DRY_RUN
    ? new S3Client({
        region: REGION,
        credentials: {
            accessKeyId: ACCESS_KEY,
            secretAccessKey: SECRET_KEY, ...(SESSION_TOKEN ? {sessionToken: SESSION_TOKEN} : {})
        }
    })
    : null;
if (!DRY_RUN && (!ACCESS_KEY || !SECRET_KEY)) {
    console.error("Missing AWS credentials.");
    process.exit(1);
}

/** Newly-added areas → number of carousel images expected (matches areas.ts). */
const NEW_AREAS = {
    "north-beach": 6, "brickell-key": 6, "bal-harbour": 6, "hallandale-hollywood": 6,
    "north-miami": 6, "surfside": 6, "south-beach": 6, "fisher-island": 6,
};

const projectsTs = readFileSync(resolve(root, "src", "data", "projects.ts"), "utf-8");

function parseProjects(content) {
    const out = [];
    const re = /\{ id: '([^']+)', name: '([^']+)',[^]*?areaId: '([^']+)', areaName: '([^']+)'/g;
    let m;
    while ((m = re.exec(content)) !== null) out.push({id: m[1], name: m[2].replace(/\\'/g, "'"), areaId: m[3]});
    return out;
}

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36";

async function fetchText(url) {
    const r = await fetch(url, {headers: {"User-Agent": UA, Accept: "text/html,*/*"}, redirect: "follow"});
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.text();
}

async function fetchBuffer(url) {
    const r = await fetch(url, {headers: {"User-Agent": UA, Accept: "image/*,*/*"}, redirect: "follow"});
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return Buffer.from(await r.arrayBuffer());
}

const STOP = new Set(["the", "at", "by", "of", "and", "residences", "residence", "miami", "beach", "tower", "towers", "fendi", "casa", "hotel", "club", "private", "north", "south", "village", "island", "islands", "coconut", "grove", "bay", "harbor", "world", "center"]);
const nameTokens = (n) => n.toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w));

function candidateDomains(name) {
    const words = name.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter(Boolean);
    const filler = new Set(["the", "at", "by", "of"]);
    const generic = ["miami", "residences", "residence", "condos", "condo", "beach", "island", "islands"];
    const core = words.filter((w) => !filler.has(w));
    const stems = new Set();
    const join = (a) => a.join("");
    stems.add(join(core));
    let arr = [...core];
    while (arr.length > 1 && generic.includes(arr[arr.length - 1])) {
        arr = arr.slice(0, -1);
        stems.add(join(arr));
    }
    // (no all-generic-removed stem — avoids colliding with global parent brands)
    const c = [];
    for (const s of stems) {
        if (s.length < 4) continue;
        c.push(`https://${s}.com/`, `https://www.${s}.com/`);
    }
    return c;
}

function extractMeta(html, prop) {
    const tag = html.match(new RegExp(`<meta[^>]+(?:property|name)=["']${prop}["'][^>]*>`, "i"))?.[0];
    return tag ? (tag.match(/content=["']([^"']+)["']/i)?.[1] || null) : null;
}

function validatePage(html, name) {
    const hay = [extractMeta(html, "og:title"), extractMeta(html, "og:site_name"), html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1]].filter(Boolean).join(" ").toLowerCase();
    const toks = nameTokens(name);
    if (!toks.length) return true;
    return toks.filter((t) => hay.includes(t)).length / toks.length >= 0.5;
}

async function discoverSite(name) {
    for (const url of candidateDomains(name)) {
        try {
            const html = await fetchText(url);
            if (validatePage(html, name)) return {url, html};
        } catch { /* next */
        }
    }
    return null;
}

const abs = (base, u) => {
    try {
        return new URL(u, base).href;
    } catch {
        return null;
    }
};

function imageCandidates(html, baseUrl) {
    const urls = new Set();
    const hero = new Set();
    const add = (u, isHero = false) => {
        const a = u && abs(baseUrl, u);
        if (a) {
            const c = a.split("#")[0];
            urls.add(c);
            if (isHero) hero.add(c);
        }
    };
    add(extractMeta(html, "og:image"), true);
    add(extractMeta(html, "twitter:image"), true);
    for (const m of html.matchAll(/<img[^>]+(?:src|data-src|data-lazy-src)=["']([^"']+)["']/gi)) add(m[1]);
    for (const m of html.matchAll(/srcset=["']([^"']+)["']/gi)) add(m[1].split(",").pop().trim().split(/\s+/)[0]);
    for (const m of html.matchAll(/background-image:\s*url\((['"]?)([^'")]+)\1\)/gi)) add(m[2]);
    return [...urls].filter((u) => /\.(jpe?g|png|webp|avif)(\?|$)/i.test(u) && !/(logo|icon|favicon|sprite|placeholder|avatar|loader|spinner)/i.test(u)).map((u) => ({
        u,
        hero: hero.has(u)
    }));
}

const buildWebp = (buf, width) => sharp(buf).rotate().resize({
    width,
    withoutEnlargement: true
}).webp({quality: 80}).toBuffer();
const buildThumbWebp = (buf) => sharp(buf).rotate().resize({
    width: 1200,
    height: 900,
    fit: "cover",
    position: "attention",
    withoutEnlargement: true
}).webp({quality: 80}).toBuffer();
const meta = async (buf) => {
    try {
        return await sharp(buf).metadata();
    } catch {
        return null;
    }
};

async function upload(buf, key, type) {
    if (DRY_RUN) return;
    await s3.send(new PutObjectCommand({Bucket: BUCKET, Key: key, Body: buf, ContentType: type}));
}

async function main() {
    const projects = parseProjects(projectsTs);
    const areaIds = ONLY_AREAS || Object.keys(NEW_AREAS);
    console.log(`Mode: ${DRY_RUN ? "DRY-RUN (no upload)" : "UPLOAD"} | areas: ${areaIds.length}\n`);

    const report = [];
    for (const areaId of areaIds) {
        const carouselCount = NEW_AREAS[areaId] || 6;
        const areaProjects = projects.filter((p) => p.areaId === areaId);
        process.stdout.write(`[${areaId}] projects=${areaProjects.length} ... `);

        const images = [];
        for (const p of areaProjects) {
            if (images.length >= carouselCount + 2) break;
            const site = await discoverSite(p.name).catch(() => null);
            if (!site) continue;
            for (const c of imageCandidates(site.html, site.url)) {
                if (images.length >= carouselCount + 4) break;
                try {
                    const buf = await fetchBuffer(c.u);
                    const md = await meta(buf);
                    const w = md?.width || 0;
                    if (c.hero || w >= 1000) images.push({buf, w});
                } catch { /* skip */
                }
            }
        }
        if (images.length === 0) {
            console.log("NO IMAGES");
            report.push({areaId, status: "no-images"});
            continue;
        }
        images.sort((a, b) => (b.w || 0) - (a.w || 0));

        const hero = images[0];
        await upload(await buildThumbWebp(hero.buf), `assets2/areas/${areaId}/thumbnail.webp`, "image/webp");
        await upload(await buildWebp(hero.buf, 2560), `assets2/areas/${areaId}/banner.webp`, "image/webp");
        let n = 0;
        for (const img of images.slice(0, carouselCount)) {
            n += 1;
            await upload(await buildWebp(img.buf, 2000), `assets2/areas/${areaId}/carousel-${n}.webp`, "image/webp");
        }
        console.log(`OK images=${images.length} carousel=${n}`);
        report.push({areaId, status: "ok", images: images.length, carousel: n});
    }

    const outDir = resolve(root, "scripts", "_out");
    mkdirSync(outDir, {recursive: true});
    writeFileSync(resolve(outDir, "area-media-report.json"), JSON.stringify(report, null, 2));
    const ok = report.filter((r) => r.status === "ok").length;
    console.log(`\nDone. ok=${ok}/${report.length}. Report: scripts/_out/area-media-report.json`);
}

main().catch((e) => {
    console.error(e);
    process.exit(1);
});

