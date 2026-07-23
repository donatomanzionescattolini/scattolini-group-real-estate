/* eslint-env node */
/**
 * upload-compass-areas.mjs
 * --------------------------------------------------------------------------
 * Sources high-quality neighborhood photography from Compass neighborhood
 * guides (compass.com/neighborhood-guides/miami/{slug}) and uploads it as
 * AREA media to S3, REPLACING banner/thumbnail/carousel:
 *
 *   assets2/areas/{areaId}/banner.webp
 *   assets2/areas/{areaId}/thumbnail.webp
 *   assets2/areas/{areaId}/carousel-{N}.webp
 *
 * Areas Compass doesn't cover are skipped (reported), so nothing breaks.
 *
 * Usage:
 *   node scripts/upload-compass-areas.mjs --dry-run
 *   node scripts/upload-compass-areas.mjs --upload
 *   node scripts/upload-compass-areas.mjs --upload --areas=south-beach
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
const areasArg = args.find((a) => a.startsWith("--areas="));
const ONLY = areasArg ? areasArg.slice("--areas=".length).split(",").map((s) => s.trim()).filter(Boolean) : null;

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

/** our area-id -> Compass neighborhood-guide slug. Unlisted/unknown are skipped. */
const COMPASS = {
    brickell: "brickell",
    "miami-beach": "central-beach",
    edgewater: "edgewater",
    downtown: "downtown-miami",
    "coconut-grove": "coconut-grove",
    "coral-gables": "coral-gables",
    "sunny-isles": "sunny-isles-beach",
    wynwood: "wynwood",
    "midtown-miami": "midtown-miami",
    hollywood: "hollywood",
    "hallandale-hollywood": "hollywood",
    aventura: "aventura",
    "pompano-beach": "pompano-beach",
    "west-palm-beach": "west-palm-beach",
    pinecrest: "pinecrest",
    "pembroke-pines": "pembroke-pines",
    "north-beach": "north-beach",
    "south-beach": "south-beach",
    "bal-harbour": "bal-harbour",
    surfside: "surfside",
    "ft-lauderdale": "fort-lauderdale",
    "dania-beach": "dania-beach",
    doral: "doral",
    "north-bay-village": "north-bay-village",
    "boca-raton": "boca-raton",
    "central-beach": "central-beach",
    "coral-springs": "coral-springs",
    "deerfield-beach": "deerfield-beach",
    "delray-beach": "delray-beach",
    "jupiter": "jupiter",
    "key-biscayne": "key-biscayne",
    "las-olas-isles": "las-olas-isles",
    "palm-beach-gardens": "palm-beach-gardens",
    plantation: "plantation",
    sunrise: "sunrise",
    "upper-east-side": "upper-east-side",
    "victoria-park": "victoria-park",
    weston: "weston",
};

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getText(url) {
    for (let a = 1; a <= 3; a += 1) {
        try {
            const r = await fetch(url, {headers: {"User-Agent": UA, Accept: "text/html,*/*"}, redirect: "follow"});
            if (r.ok) return r.text();
            if (r.status === 404) return null;
        } catch { /* retry */
        }
        await sleep(500 * a);
    }
    return null;
}

async function getBuf(url) {
    const r = await fetch(url, {headers: {"User-Agent": UA, Accept: "image/*,*/*"}, redirect: "follow"});
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return Buffer.from(await r.arrayBuffer());
}

const metaOf = async (b) => {
    try {
        return await sharp(b).metadata();
    } catch {
        return null;
    }
};

/** Editorial neighborhood photos from Contentful, largest variants, slug-named first. */
function compassImages(html, slug) {
    const s = new Set();
    // 1) standard <img>/srcset attributes
    for (const m of html.matchAll(/(?:src|data-src|srcset)=["']([^"']+)["']/gi)) for (const part of m[1].split(",")) s.add(part.trim().split(/\s+/)[0]);
    // 2) any Contentful asset URL anywhere in the HTML (JSON/script blobs, lazy data)
    for (const m of html.matchAll(/https?:\\?\/\\?\/images\.ctfassets\.net\\?\/[^\s"'<>\\]+?\.(?:jpe?g|png|webp)/gi)) s.add(m[0].replace(/\\\//g, "/"));
    for (const m of html.matchAll(/\/\/images\.ctfassets\.net\/[^\s"'<>\\]+?\.(?:jpe?g|png|webp)/gi)) s.add(m[0]);
    const urls = [...s]
        .map((u) => (u.startsWith("//") ? "https:" + u : u))
        .filter((u) => /images\.ctfassets\.net/i.test(u) && /\.(jpe?g|png|webp)(\?|$)/i.test(u))
        .filter((u) => !/thumb-small|appstore|playstore|logo|icon|avatar/i.test(u))
        .map((u) => u.split("?")[0]) // strip any size params, request big below
        .map((u) => `${u}?w=2560&fm=jpg&q=80`);
    const uniq = [...new Set(urls)];
    // editorial photos whose filename includes the neighborhood slug come first
    const sl = slug.toLowerCase();
    const named = uniq.filter((u) => decodeURIComponent(u).toLowerCase().includes(sl));
    const rest = uniq.filter((u) => !named.includes(u));
    return [...named, ...rest];
}

const webp = (b, w) => sharp(b).rotate().resize({width: w, withoutEnlargement: true}).webp({quality: 82}).toBuffer();
const thumb = (b) => sharp(b).rotate().resize({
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

const CAROUSEL = 6;

async function main() {
    let areaIds = Object.keys(COMPASS);
    if (ONLY) areaIds = areaIds.filter((a) => ONLY.includes(a));
    console.log(`Mode: ${DRY_RUN ? "DRY-RUN" : "UPLOAD"} | areas: ${areaIds.length}\n`);

    // Compass slugs are case-sensitive (e.g. "Brickell"). Resolve exact casing
    // from the listing page so our lowercase map still finds the right URL.
    const listing = (await getText("https://www.compass.com/neighborhood-guides/miami/")) || "";
    const exactBySlug = new Map();
    for (const m of listing.matchAll(/\/neighborhood-guides\/miami\/([A-Za-z0-9-]+)\//g)) {
        exactBySlug.set(m[1].toLowerCase(), m[1]);
    }

    const report = [];
    for (let i = 0; i < areaIds.length; i += 1) {
        const areaId = areaIds[i];
        const want = COMPASS[areaId];
        // try exact-from-listing, then a few casings (Compass slugs are case-sensitive)
        const cap = (w) => w.charAt(0).toUpperCase() + w.slice(1);
        const variants = [...new Set([
            exactBySlug.get(want.toLowerCase()),
            want,
            want.toLowerCase(),
            want.split("-").map(cap).join("-"),
            cap(want),
        ].filter(Boolean))];
        process.stdout.write(`[${i + 1}/${areaIds.length}] ${areaId} <- ${variants[0]}\n`);
        await sleep(250);
        let html = null;
        let slug = variants[0];
        for (const v of variants) {
            html = await getText(`https://www.compass.com/neighborhood-guides/miami/${v}/`);
            if (html) {
                slug = v;
                break;
            }
        }
        if (!html) {
            console.log("   not on Compass (404)");
            report.push({areaId, slug, status: "not-found"});
            continue;
        }
        const urls = compassImages(html, slug);
        const good = [];
        for (const u of urls) {
            if (good.length >= CAROUSEL + 2) break;
            try {
                const buf = await getBuf(u);
                const md = await metaOf(buf);
                if ((md?.width || 0) >= 1000) good.push({buf, w: md.width, u});
            } catch { /* skip */
            }
        }
        console.log(`   usable=${good.length}`);
        for (const g of good.slice(0, 3)) console.log(`     ${g.w}px  ${decodeURIComponent(g.u).split("/").pop().split("?")[0].slice(0, 60)}`);
        if (good.length === 0) {
            report.push({areaId, slug, status: "no-images"});
            continue;
        }
        // best (largest) image becomes the area banner + tile thumbnail
        good.sort((a, b) => (b.w || 0) - (a.w || 0));
        const hero = good[0];
        await put(await webp(hero.buf, 2560), `assets2/areas/${areaId}/banner.webp`, "image/webp");
        await put(await thumb(hero.buf), `assets2/areas/${areaId}/thumbnail.webp`, "image/webp");
        // Only (re)build the carousel when Compass yields a real set (>=3); never
        // delete existing carousel images, so areas we already populated aren't shrunk.
        let n = 0;
        if (good.length >= 3) {
            for (const g of good.slice(0, CAROUSEL)) {
                n += 1;
                await put(await webp(g.buf, 2000), `assets2/areas/${areaId}/carousel-${n}.webp`, "image/webp");
            }
        }
        console.log(`   ${DRY_RUN ? "[dry-run] would upload" : "uploaded"} banner + thumb${n ? ` + ${n} carousel` : ""}`);
        report.push({areaId, slug, status: "ok", images: good.length, carousel: n});
    }
    const outDir = resolve(root, "scripts", "_out");
    mkdirSync(outDir, {recursive: true});
    writeFileSync(resolve(outDir, "compass-report.json"), JSON.stringify(report, null, 2));
    const ok = report.filter((r) => r.status === "ok").length;
    console.log(`\nDone. ok=${ok}/${report.length}.`);
}

main().catch((e) => {
    console.error(e);
    process.exit(1);
});
