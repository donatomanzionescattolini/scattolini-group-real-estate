/* eslint-env node */
/**
 * fetch-web-media.mjs
 * ----------------------------------------------------------------------------
 * Harvests real project media (gallery photos, banner, thumbnail, brochure
 * PDFs) from the OPEN WEB — prioritising each development's OFFICIAL website
 * over MiamiResidential.
 *
 * Source priority per project:
 *   1. Official site listed in OFFICIAL_SITES (hand-curated, extend freely).
 *   2. An official site auto-discovered by following outbound links on the
 *      MiamiResidential project page (matched against the project name).
 *   3. The MiamiResidential project page gallery itself (full gallery, not just
 *      the single thumbnail the old script used) — used as a fallback so every
 *      project still gets richer media than before.
 *
 * Unlike upload-miamiresidential-media.mjs (which grabbed ONE thumbnail), this
 * scrapes whole pages, keeps only high-resolution photos, de-dupes them, and
 * uploads a proper banner + multi-image gallery + thumbnail + PDFs.
 *
 * Usage:
 *   node scripts/fetch-web-media.mjs                # all projects
 *   node scripts/fetch-web-media.mjs --only=alba,ora
 *   node scripts/fetch-web-media.mjs --area=brickell
 *   node scripts/fetch-web-media.mjs --dry          # report only, no uploads
 *   node scripts/fetch-web-media.mjs --clear        # wipe old gallery first
 *   node scripts/fetch-web-media.mjs --max=14       # max gallery images
 * ----------------------------------------------------------------------------
 */
import {existsSync, readFileSync} from "node:fs";
import {dirname, resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {DeleteObjectCommand, ListObjectsV2Command, PutObjectCommand, S3Client,} from "@aws-sdk/client-s3";
import sharp from "sharp";

const __dir = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dir, "..");

/* ----------------------------- env loading ------------------------------ */
function loadDotEnv(path) {
    if (!existsSync(path)) return;
    for (const line of readFileSync(path, "utf-8").split(/\r?\n/)) {
        const t = line.trim();
        if (!t || t.startsWith("#")) continue;
        const eq = t.indexOf("=");
        if (eq === -1) continue;
        const key = t.slice(0, eq).trim();
        const val = t.slice(eq + 1).trim().replace(/^['"]|['"]$/g, "");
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

/* ------------------------------- CLI args ------------------------------- */
const args = process.argv.slice(2);
const DRY = args.includes("--dry");
const CLEAR = args.includes("--clear");
const ONLY = (args.find((a) => a.startsWith("--only=")) || "").split("=")[1]?.split(",").filter(Boolean);
const AREA = (args.find((a) => a.startsWith("--area=")) || "").split("=")[1];
const MAX_GALLERY = Number((args.find((a) => a.startsWith("--max=")) || "").split("=")[1]) || 12;

if (!DRY && (!ACCESS_KEY || !SECRET_KEY)) {
    console.error("Missing AWS credentials. Use --dry to test without uploading.");
    process.exit(1);
}

const s3 = ACCESS_KEY
    ? new S3Client({
        region: REGION,
        credentials: {
            accessKeyId: ACCESS_KEY,
            secretAccessKey: SECRET_KEY,
            ...(SESSION_TOKEN ? {sessionToken: SESSION_TOKEN} : {}),
        },
    })
    : null;

/* --------------------------- tuning constants --------------------------- */
const MIN_WIDTH = 1000; // ignore anything narrower — logos, icons, thumbs
const MIN_AREA = 1000 * 700; // ignore tiny / banner-strip images
const MIN_BYTES = 45_000; // ignore lightweight placeholders
const REQUEST_DELAY = 250; // politeness between requests (ms)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const BROWSER_HEADERS = {
    "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
    Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.8,es;q=0.6",
    "Upgrade-Insecure-Requests": "1",
    "Sec-Fetch-Dest": "document",
    "Sec-Fetch-Mode": "navigate",
    "Sec-Fetch-Site": "none",
};

// Hosts that are never the official project site (socials, CDNs, trackers…).
const BLOCKED_HOSTS = [
    "facebook.com", "instagram.com", "twitter.com", "x.com", "linkedin.com",
    "youtube.com", "youtu.be", "vimeo.com", "tiktok.com", "pinterest.com",
    "google.com", "googletagmanager.com", "gstatic.com", "doubleclick.net",
    "fonts.googleapis.com", "fonts.gstatic.com", "wp.com", "gravatar.com",
    "cloudflare.com", "jsdelivr.net", "unpkg.com", "schema.org", "w3.org",
    "whatsapp.com", "wa.me", "maps.google.com", "goo.gl", "bit.ly",
    "miamiresidential.com",
];

// Substrings that mark an image as decorative (skip).
const SKIP_IMG = /logo|icon|favicon|sprite|placeholder|avatar|badge|flag|spinner|loader|arrow|map|footer|header|watermark|qr[-_]?code/i;

/**
 * Hand-curated official websites. Auto-discovery handles the rest, but adding
 * entries here makes results far more accurate. Extend as you confirm URLs.
 */
const OFFICIAL_SITES = {
    "alba-palm-beach": "https://www.albapalmbeach.com",
    baccarat: "https://www.baccaratresidencesmiami.com",
    cipriani: "https://www.cipriani-residences.com",
    "888-brickell-dolce-and-gabbana-residences": "https://www.888brickell.com",
    "mercedes-benz-places-miami": "https://www.mercedesbenzplaces-miami.com",
    "st-regis-brickell": "https://www.stregisresidencesbrickell.com",
    "waldorf-astoria": "https://www.waldorfastoriaresidencesmiami.com",
    "bentley-residences": "https://www.bentleyresidencesmiami.com",
    "aston-martin": "https://www.astonmartinresidences.com",
    "five-park": "https://www.fiveparkmiamibeach.com",
    "aria-reserve": "https://www.ariareserve.com",
    "edition-residences": "https://www.editionresidencesmiami.com",
    anantara: "https://www.anantararesidencesmiami.com",
    "the-perigon-miami-beach": "https://www.theperigon.com",
    "terra-sol": "https://www.lennar.com/new-homes/florida/miami/homestead/terra-sol",
    "faena-residences-miami-river": "https://residencesatmiamiriver.com",
    "501-first-residences": "https://501firstmiami.com",
    "frida-kahlo-wynwood": "https://fridakahloresidences.com",
    "hollywood-moon": "https://hollywoodmoonfl.com",
    "oasis-hallandale": "https://www.oasishallandalecondo.com",
    "palm-tree-residences": "https://palmtreeresidencesmiami.com",
    "koya-bay": "https://koyabay.com",
    "melia-brickell": "https://meliaresidencesbrickell.com",
    "four-seasons-private-residences-coconut-grove": "https://fourseasonsprivateresidencescoconutgrove.com",
    "surf-row-residences": "https://www.surfrowresidences.com",
    "miami-design-residences": "https://www.fouquetsmiami.com",
    "one-west-12-miami": "https://www.onew12.com",
    "cloud-one-residences": "https://thecloudoneresidenceswynwood.com",
    "one-twenty-brickell-residences": "https://onetwenty.miami",
};

/* --------------------------- parse projects.ts -------------------------- */
function parseProjects() {
    const content = readFileSync(resolve(root, "src", "data", "projects.ts"), "utf-8");
    const out = [];
    for (const line of content.split(/\r?\n/)) {
        const t = line.trim();
        if (!t.startsWith("{ id:")) continue;
        const id = /id: '([^']+)'/.exec(t)?.[1];
        const areaId = /areaId: '([^']+)'/.exec(t)?.[1];
        const name = /name: '([^']+)'/.exec(t)?.[1];
        const factsheet = /factsheetPdf: '([^']+)'/.exec(t)?.[1];
        const image = /image: '([^']+)'/.exec(t)?.[1];
        if (!id || !areaId) continue;
        // MiamiResidential project page (slug page, NOT the thumbnail image).
        let mrPage;
        if (factsheet && factsheet.includes("miamiresidential.com")) {
            mrPage = factsheet.endsWith("/") ? factsheet : `${factsheet}/`;
        }
        // Direct image URLs already hard-coded in projects.ts. MiamiResidential's
        // HTML pages are 403-firewalled against scraping, but these direct image
        // URLs return 200 — so they serve as a guaranteed last-resort source.
        const seedImages = [];
        for (const m of t.matchAll(/'(https?:\/\/[^']+\.(?:jpe?g|png|webp))'/gi)) seedImages.push(m[1]);
        out.push({id, areaId, name: name || id, mrPage, image, seedImages: [...new Set(seedImages)]});
    }
    return out;
}

/* ------------------------------ networking ------------------------------ */
async function fetchHtml(url) {
    try {
        const res = await fetch(url, {headers: BROWSER_HEADERS, redirect: "follow"});
        if (!res.ok) return null;
        const ct = res.headers.get("content-type") || "";
        if (!ct.includes("html")) return null;
        return {html: await res.text(), finalUrl: res.url};
    } catch {
        return null;
    }
}

async function fetchBuffer(url) {
    const res = await fetch(url, {
        headers: {...BROWSER_HEADERS, Accept: "image/avif,image/webp,image/*,application/pdf,*/*"},
        redirect: "follow",
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return Buffer.from(await res.arrayBuffer());
}

/* --------------------------- URL extraction ----------------------------- */
function hostOf(url) {
    try {
        return new URL(url).hostname.replace(/^www\./, "");
    } catch {
        return "";
    }
}

function isBlockedHost(url) {
    const h = hostOf(url);
    return BLOCKED_HOSTS.some((b) => h === b || h.endsWith(`.${b}`));
}

function resolveUrl(src, base) {
    try {
        return new URL(src, base).href;
    } catch {
        return null;
    }
}

/** Pull every plausible image URL out of an HTML document. */
function extractImageUrls(html, baseUrl) {
    const urls = new Set();
    const add = (raw) => {
        if (!raw) return;
        const abs = resolveUrl(raw.trim(), baseUrl);
        if (!abs) return;
        if (!/\.(jpe?g|png|webp)(\?|$)/i.test(abs)) return;
        if (SKIP_IMG.test(abs)) return;
        // Drop WordPress dimension-suffixed thumbnails (-1024x768.jpg).
        if (/-\d{2,4}x\d{2,4}\.(jpe?g|png|webp)/i.test(abs)) return;
        urls.add(abs.split("?")[0]);
    };

    // og:image / twitter:image
    for (const m of html.matchAll(/<meta[^>]+(?:property|name)=["'](?:og:image|twitter:image)[^>]*content=["']([^"']+)["']/gi)) add(m[1]);
    // <img src>
    for (const m of html.matchAll(/<img[^>]+src=["']([^"']+)["']/gi)) add(m[1]);
    // data-src / lazy loading
    for (const m of html.matchAll(/data-(?:src|lazy-src|original)=["']([^"']+)["']/gi)) add(m[1]);
    // srcset (take the largest candidate of each set)
    for (const m of html.matchAll(/srcset=["']([^"']+)["']/gi)) {
        const candidates = m[1].split(",").map((s) => s.trim().split(/\s+/)[0]);
        candidates.forEach(add);
    }
    // CSS background-image urls
    for (const m of html.matchAll(/background-image\s*:\s*url\(["']?([^"')]+)["']?\)/gi)) add(m[1]);
    // Bare links to image files
    for (const m of html.matchAll(/href=["']([^"']+\.(?:jpe?g|png|webp))["']/gi)) add(m[1]);

    return [...urls];
}

/** Pull PDF links out of an HTML document. */
function extractPdfUrls(html, baseUrl) {
    const urls = new Set();
    for (const m of html.matchAll(/href=["']([^"']+\.pdf)["']/gi)) {
        const abs = resolveUrl(m[1], baseUrl);
        if (abs) urls.add(abs.split("?")[0]);
    }
    for (const m of html.matchAll(/https?:\/\/[^\s"'<>]+\.pdf/gi)) urls.add(m[0].split("?")[0]);
    return [...urls];
}

/** Score an external domain by how well it matches the project name. */
function nameMatchScore(host, name) {
    const tokens = name
        .toLowerCase()
        .replace(/[^a-z0-9 ]/g, " ")
        .split(/\s+/)
        .filter((w) => w.length > 2 && !["the", "residences", "miami", "beach", "and"].includes(w));
    const flat = host.toLowerCase().replace(/[^a-z0-9]/g, "");
    let score = 0;
    for (const tok of tokens) if (flat.includes(tok)) score += 1;
    return score;
}

/** Discover an official site by inspecting outbound links on the MR page. */
function discoverOfficialSite(html, name) {
    const candidates = new Map(); // host -> {url, score}
    for (const m of html.matchAll(/href=["'](https?:\/\/[^"']+)["']/gi)) {
        const url = m[1];
        if (isBlockedHost(url)) continue;
        const host = hostOf(url);
        if (!host) continue;
        const score = nameMatchScore(host, name);
        if (score <= 0) continue;
        const prev = candidates.get(host);
        if (!prev || score > prev.score) candidates.set(host, {url: `https://${host}`, score});
    }
    let best = null;
    for (const c of candidates.values()) if (!best || c.score > best.score) best = c;
    return best && best.score >= 1 ? best.url : null;
}

// Common sub-pages worth crawling on an official marketing site.
const SEED_PATHS = ["", "/", "/gallery", "/galleries", "/photos", "/residences", "/amenities", "/the-building", "/building", "/floor-plans", "/floorplans", "/downloads", "/media"];

/* ------------------------- gather candidate media ----------------------- */
async function gatherFromSite(baseUrl) {
    const images = new Set();
    const pdfs = new Set();
    const visited = new Set();
    for (const path of SEED_PATHS) {
        const url = baseUrl.replace(/\/$/, "") + path;
        if (visited.has(url)) continue;
        visited.add(url);
        const page = await fetchHtml(url);
        await sleep(REQUEST_DELAY);
        if (!page) continue;
        extractImageUrls(page.html, page.finalUrl).forEach((u) => images.add(u));
        extractPdfUrls(page.html, page.finalUrl).forEach((u) => pdfs.add(u));
    }
    return {images: [...images], pdfs: [...pdfs]};
}

/* ------------------------- image processing ----------------------------- */
async function buildJpeg(buffer, width) {
    return sharp(buffer).rotate().resize({width, withoutEnlargement: true}).jpeg({
        quality: 84,
        mozjpeg: true
    }).toBuffer();
}

async function buildThumbWebp(buffer) {
    return sharp(buffer)
        .rotate()
        .resize({width: 1200, height: 900, fit: "cover", position: "attention", withoutEnlargement: true})
        .webp({quality: 80})
        .toBuffer();
}

/** Download + qualify images: keep only high-res, de-duped photos. */
async function qualifyImages(urls, opts = {}) {
    const minWidth = opts.minWidth ?? MIN_WIDTH;
    const minArea = opts.minArea ?? MIN_AREA;
    const minBytes = opts.minBytes ?? MIN_BYTES;
    const kept = [];
    const seen = new Set();
    for (const url of urls) {
        try {
            const buf = await fetchBuffer(url);
            await sleep(REQUEST_DELAY);
            if (buf.length < minBytes) continue;
            const meta = await sharp(buf).metadata();
            if (!meta.width || !meta.height) continue;
            if (meta.width < minWidth || meta.width * meta.height < minArea) continue;
            const key = `${meta.width}x${meta.height}:${Math.round(buf.length / 1024)}`;
            if (seen.has(key)) continue;
            seen.add(key);
            kept.push({url, buf, width: meta.width, height: meta.height});
        } catch {
            /* skip unreachable image */
        }
    }
    // Highest resolution first.
    kept.sort((a, b) => b.width * b.height - a.width * a.height);
    return kept;
}

/* ------------------------------- uploads -------------------------------- */
async function upload(buf, key, type) {
    if (DRY || !s3) {
        console.log(`    [dry] would upload ${key} (${Math.round(buf.length / 1024)} KB)`);
        return;
    }
    await s3.send(new PutObjectCommand({Bucket: BUCKET, Key: key, Body: buf, ContentType: type}));
}

async function clearGallery(id) {
    if (DRY || !s3) return;
    const Prefix = `assets2/desarrollos/${id}/image-gallery/`;
    const listed = await s3.send(new ListObjectsV2Command({Bucket: BUCKET, Prefix}));
    for (const obj of listed.Contents || []) {
        await s3.send(new DeleteObjectCommand({Bucket: BUCKET, Key: obj.Key}));
    }
}

/* --------------------------------- run ---------------------------------- */
async function processProject(project) {
    const {id, areaId, name, mrPage} = project;
    console.log(`\n=== ${name} (${id}) ===`);

    // 1. Resolve the best source: official site (curated or discovered), else MR page.
    let officialSite = OFFICIAL_SITES[id] || null;
    let mrHtml = null;
    if (mrPage) {
        const page = await fetchHtml(mrPage);
        await sleep(REQUEST_DELAY);
        mrHtml = page?.html || null;
        if (!officialSite && mrHtml) officialSite = discoverOfficialSite(mrHtml, name);
    }

    const sources = [];
    if (officialSite) sources.push({kind: "official", base: officialSite});
    if (mrPage) sources.push({kind: "miamiresidential", base: mrPage, html: mrHtml});

    if (sources.length === 0) {
        console.log("  ! no source page known — add an entry to OFFICIAL_SITES. Skipping.");
        return {id, skipped: true};
    }

    // 2. Collect candidate media, preferring official-site results.
    let images = [];
    let pdfs = [];
    for (const src of sources) {
        console.log(`  source: ${src.kind} → ${src.base}`);
        if (src.kind === "miamiresidential" && src.html) {
            images = images.concat(extractImageUrls(src.html, src.base));
            pdfs = pdfs.concat(extractPdfUrls(src.html, src.base));
        } else {
            const got = await gatherFromSite(src.base);
            images = images.concat(got.images);
            pdfs = pdfs.concat(got.pdfs);
        }
        // If the official site already yielded plenty, don't bother with MR.
        if (src.kind === "official" && images.length >= MAX_GALLERY) break;
    }
    images = [...new Set(images)];
    pdfs = [...new Set(pdfs)];
    console.log(`  found ${images.length} candidate image(s), ${pdfs.length} pdf(s)`);

    // 3. Qualify (download + filter by resolution).
    let qualified = (await qualifyImages(images)).slice(0, MAX_GALLERY);

    // 3b. Fallback: if the open web yielded nothing usable, fall back to the
    // direct image URLs already in projects.ts (relaxed thresholds) so the
    // project keeps at least its existing artwork instead of breaking.
    if (qualified.length === 0 && project.seedImages?.length) {
        console.log("  no web media qualified — falling back to projects.ts image URLs");
        qualified = (await qualifyImages(project.seedImages, {
            minWidth: 400,
            minArea: 400 * 300,
            minBytes: 8_000
        })).slice(0, MAX_GALLERY);
    }

    if (qualified.length === 0) {
        console.log("  ! no high-resolution images qualified. Skipping uploads.");
        return {id, skipped: true};
    }
    console.log(`  qualified ${qualified.length} photo(s)`);

    if (CLEAR) await clearGallery(id);

    // 4. Banner = widest landscape shot; build gallery + thumbnail.
    const prefix = `assets2/desarrollos/${id}`;
    const banner = qualified.find((q) => q.width >= q.height) || qualified[0];
    await upload(await buildJpeg(banner.buf, 2560), `${prefix}/banner.jpg`, "image/jpeg");

    for (let i = 0; i < qualified.length; i += 1) {
        const g = qualified[i];
        await upload(await buildJpeg(g.buf, 2200), `${prefix}/image-gallery/image (${i + 1}).jpg`, "image/jpeg");
    }

    const thumb = await buildThumbWebp(banner.buf);
    await upload(thumb, `assets2/areas/${areaId}/${id}.webp`, "image/webp");
    await upload(thumb, `assets/areas/${areaId}/${id}.webp`, "image/webp");

    // 5. PDFs (cap to a few; first is treated as the brochure).
    const pdfNames = ["brochure.pdf", "hoja.pdf", "planos.pdf"];
    for (let i = 0; i < Math.min(pdfs.length, pdfNames.length); i += 1) {
        try {
            const buf = await fetchBuffer(pdfs[i]);
            await sleep(REQUEST_DELAY);
            if (buf.length > 10_000) await upload(buf, `${prefix}/pdfs/${pdfNames[i]}`, "application/pdf");
        } catch {
            /* skip unreachable pdf */
        }
    }

    return {id, images: qualified.length, pdfs: Math.min(pdfs.length, pdfNames.length)};
}

async function main() {
    let projects = parseProjects();
    if (ONLY?.length) projects = projects.filter((p) => ONLY.includes(p.id));
    if (AREA) projects = projects.filter((p) => p.areaId === AREA);

    console.log(`Bucket: ${BUCKET}${DRY ? "  (DRY RUN — no uploads)" : ""}`);
    console.log(`Processing ${projects.length} project(s). Max gallery: ${MAX_GALLERY}`);

    const done = [];
    const skipped = [];
    for (const project of projects) {
        try {
            const r = await processProject(project);
            if (r.skipped) skipped.push(r.id);
            else done.push(r);
        } catch (err) {
            console.log(`  ! error: ${err?.message || err}`);
            skipped.push(project.id);
        }
    }

    console.log("\n──────── summary ────────");
    console.log(`Updated: ${done.length}`);
    for (const d of done) console.log(`  ${d.id}: ${d.images} images, ${d.pdfs} pdfs`);
    if (skipped.length) console.log(`Skipped (${skipped.length}): ${skipped.join(", ")}`);
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});

