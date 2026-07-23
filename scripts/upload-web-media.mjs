/* eslint-env node */
/**
 * upload-web-media.mjs
 * --------------------------------------------------------------------------
 * Sources project media (banner / gallery / area thumbnail) from each
 * development's OFFICIAL website (or the open web) and uploads it to S3,
 * following the conventions in AGENTS.md:
 *
 *   assets2/desarrollos/{id}/banner.jpg
 *   assets2/desarrollos/{id}/image-gallery/image (N).jpg
 *   assets2/areas/{areaId}/{id}.webp           (area tile thumbnail)
 *
 * Discovery strategy (per project, in order):
 *   1. OFFICIAL_SITES[id]            — curated override, when known
 *   2. candidate domains from name   — e.g. "Una Residences" -> unaresidences.com
 * A candidate is only accepted when the fetched page VALIDATES against the
 * project (name tokens appear in <title>/og:title/og:site_name), so we never
 * grab an unrelated brand's imagery.
 *
 * Usage:
 *   node scripts/upload-web-media.mjs --dry-run            # discover only, no upload
 *   node scripts/upload-web-media.mjs --upload             # discover + upload
 *   node scripts/upload-web-media.mjs --upload --ids a,b   # restrict to ids
 *   node scripts/upload-web-media.mjs --dry-run --all      # all projects, not just targets
 */
import {existsSync, mkdirSync, readFileSync, writeFileSync} from "node:fs";
import {dirname, join, resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {homedir} from "node:os";
import {PutObjectCommand, S3Client} from "@aws-sdk/client-s3";
import sharp from "sharp";

const __dir = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dir, "..");

/* ----------------------------- env / flags ------------------------------ */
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
const ALL = args.includes("--all");
const idsArg = args.find((a) => a.startsWith("--ids="));
const ONLY_IDS = idsArg ? idsArg.slice("--ids=".length).split(",").map((s) => s.trim()).filter(Boolean) : null;

const REGION = process.env.AWS_REGION || process.env.VITE_AWS_REGION || "us-east-1";
const BUCKET = process.env.S3_BUCKET || process.env.VITE_S3_BUCKET || "pagina-mama";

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
                secretAccessKey: envSecret, ...(envSession ? {sessionToken: envSession} : {})
            }, source: "env-vars", profile: null
        };
    }

    const credPath = join(homedir(), ".aws", "credentials");
    if (!existsSync(credPath)) return {credentials: null, source: "none", profile: null};

    const ini = parseIni(readFileSync(credPath, "utf-8"));
    const candidates = [process.env.AWS_PROFILE, "default", ...Object.keys(ini)].filter(Boolean);
    for (const profile of candidates) {
        const section = ini[profile];
        if (!section?.aws_access_key_id || !section?.aws_secret_access_key) continue;
        return {
            credentials: {
                accessKeyId: section.aws_access_key_id,
                secretAccessKey: section.aws_secret_access_key, ...(section.aws_session_token ? {sessionToken: section.aws_session_token} : {})
            }, source: "shared-credentials-file", profile
        };
    }

    return {credentials: null, source: "none", profile: null};
}

const aws = loadAwsCredentials();
const s3 = !DRY_RUN && aws.credentials
    ? new S3Client({
        region: REGION,
        credentials: aws.credentials,
    })
    : null;

if (!DRY_RUN && !aws.credentials) {
    console.error("Missing AWS credentials in env or ~/.aws/credentials. Aborting upload.");
    process.exit(1);
}

/* -------- the 62 projects that had their miamiresidential media stripped -------- */
const TARGET_IDS = new Set([
    "nobe-parc-residences", "one-twenty-signature", "the-residences-at-mandarin-oriental", "rivage-bal-harbour",
    "501-first-residences", "the-crosby-miami-world-center", "gale-hotel-and-residences",
    "cloud-one-residences", "14-roc-miami", "600-miami-world-center", "26th-and-2nd-wynwood", "one-west-12-miami",
    "palm-tree-residences", "frida-kahlo-wynwood", "7200-collins", "flow-house-miami", "melia-brickell",
    "seventeen-gables", "the-rider-residences", "smart-brickell-miami-tower-ii", "oasis-hallandale", "okan-tower",
    "smart-brickell-luxe-miami-tower-iii", "e11even-residences-beyond", "delano-residences", "hq-residences-edgewater",
    "west-eleventh-residences", "mr-c-residences-coconut-grove", "tigertail-mr-c-residences", "alhambra-parc",
    "continuum-12000-residences", "hollywood-moon", "arbor-coconut-grove", "alana-bay-harbor-islands", "surf-row-residences",
    "solina-bay-harbor-islands", "miami-design-residences", "the-lincoln-coconut-grove", "lilli-miami-edgewater",
    "continuum-club-and-residences", "la-mare-regency", "una-residences", "onda-residences-bay-harbor", "la-baia-south",
    "the-standard-residences-brickell", "bay-harbor-towers", "ziggurat-coconut-grove-miami", "koya-bay", "ponce-park-residences",
    "9900-west", "mandarin-hotel-and-residences", "ocean-terrace-miami-beach", "shore-club-private-residences",
    "pagani-north-bay-village", "ritz-carlton-residences-south-beach", "avenia-by-fendi-casa",
    "four-seasons-private-residences-coconut-grove", "ocean-house", "six-fisher-island", "the-perigon-miami-beach",
    "the-mansions-on-fisher-island", "andare-residences", "ritz-carlton-estero-bay-residences", "sixth-and-rio", "viceroy-fort-lauderdale", "ombelle", "3000-waterside",
]);

/**
 * Curated official-site overrides. Only add entries you are confident about.
 * Leave a project out to let validated auto-discovery try candidate domains.
 */
const OFFICIAL_SITES = {
    "andare-residences": "https://andareresidences.com/",
    "ritz-carlton-estero-bay-residences": "https://www.theresidencesesterobay.com/broker-resources",
    "sixth-and-rio": "https://sixthandrio.com/",
    "viceroy-fort-lauderdale": "https://viceroyfortlauderdale.com/",
    "ombelle": "https://views.paperflite.com/collections/67266a1e65b297622c1724fc/sections/67250ca37bb2813289194c96?utm_source=Paperflite%20Link",
    "3000-waterside": "https://3000waterside.com/",
};

/* ----------------------------- parse projects --------------------------- */
const projectsTs = readFileSync(resolve(root, "src", "data", "projects.ts"), "utf-8");

function parseProjects(content) {
    const out = [];
    const re = /\{ id: '([^']+)', name: '([^']+)',[^]*?areaId: '([^']+)', areaName: '([^']+)'/g;
    let m;
    while ((m = re.exec(content)) !== null) {
        out.push({id: m[1], name: m[2].replace(/\\'/g, "'"), areaId: m[3], areaName: m[4]});
    }
    return out;
}

/* ------------------------------ http helpers ---------------------------- */
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36";

async function fetchText(url) {
    const res = await fetch(url, {headers: {"User-Agent": UA, Accept: "text/html,*/*"}, redirect: "follow"});
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.text();
}

async function fetchBuffer(url) {
    const res = await fetch(url, {headers: {"User-Agent": UA, Accept: "image/*,*/*"}, redirect: "follow"});
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return Buffer.from(await res.arrayBuffer());
}

/* ------------------------- discovery + validation ----------------------- */
const STOP = new Set(["the", "at", "by", "of", "and", "residences", "residence", "miami", "beach", "tower", "towers", "fendi", "casa", "hotel", "club", "private", "north", "south", "village", "island", "islands", "coconut", "grove", "bay", "harbor", "world", "center"]);

function nameTokens(name) {
    return name.toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w));
}

function candidateDomains(name) {
    const words = name.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter(Boolean);
    const filler = new Set(["the", "at", "by", "of"]);
    const generic = ["miami", "residences", "residence", "condos", "condo", "beach", "island", "islands"];
    const core = words.filter((w) => !filler.has(w));
    const stems = new Set();
    const join = (arr) => arr.join("");
    stems.add(join(core));
    // progressively drop trailing generic words: "onewest12miami" -> "onewest12"
    let arr = [...core];
    while (arr.length > 1 && generic.includes(arr[arr.length - 1])) {
        arr = arr.slice(0, -1);
        stems.add(join(arr));
    }
    // NOTE: deliberately NOT generating an "all-generic-removed" stem — for
    // brand-shared projects (e.g. "Residences at Mandarin Oriental") that would
    // collide with the global parent brand (mandarinoriental.com). Progressive
    // trailing-drop keeps the distinctive leading tokens, avoiding false matches.
    const cands = [];
    for (const s of stems) {
        if (s.length < 4) continue;
        cands.push(`https://${s}.com/`, `https://www.${s}.com/`);
    }
    return cands;
}

function extractMeta(html, prop) {
    const re = new RegExp(`<meta[^>]+(?:property|name)=["']${prop}["'][^>]*>`, "i");
    const tag = html.match(re)?.[0];
    if (!tag) return null;
    return tag.match(/content=["']([^"']+)["']/i)?.[1] || null;
}

function validatePage(html, project) {
    const hay = [
        extractMeta(html, "og:title"),
        extractMeta(html, "og:site_name"),
        html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1],
    ].filter(Boolean).join(" ").toLowerCase();
    const toks = nameTokens(project.name);
    if (toks.length === 0) return true;
    const hits = toks.filter((t) => hay.includes(t)).length;
    return hits / toks.length >= 0.5;
}

async function discoverSite(project) {
    if (OFFICIAL_SITES[project.id]) {
        const url = OFFICIAL_SITES[project.id];
        const html = await fetchText(url).catch(() => null);
        if (html) return {url, html, source: "curated"};
    }
    for (const url of candidateDomains(project.name)) {
        try {
            const html = await fetchText(url);
            if (validatePage(html, project)) return {url, html, source: "auto"};
        } catch { /* try next */
        }
    }
    return null;
}

/* --------------------------- image extraction --------------------------- */
function abs(base, u) {
    try {
        return new URL(u, base).href;
    } catch {
        return null;
    }
}

function imageCandidates(html, baseUrl) {
    const urls = new Set();
    const hero = new Set(); // og/twitter hero images are accepted regardless of size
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
    // <img src / data-src / data-lazy-src>
    for (const m of html.matchAll(/<img[^>]+(?:src|data-src|data-lazy-src)=["']([^"']+)["']/gi)) add(m[1]);
    // srcset (take last/largest)
    for (const m of html.matchAll(/srcset=["']([^"']+)["']/gi)) {
        const last = m[1].split(",").pop().trim().split(/\s+/)[0];
        add(last);
    }
    // inline background-image
    for (const m of html.matchAll(/background-image:\s*url\((['"]?)([^'")]+)\1\)/gi)) add(m[2]);

    // Next.js pages (e.g. Paperflite) often store media in __NEXT_DATA__ JSON.
    const nextDataRaw = html.match(/<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/i)?.[1];
    if (nextDataRaw) {
        try {
            const nextData = JSON.parse(nextDataRaw);
            const blob = JSON.stringify(nextData);
            for (const m of blob.matchAll(/https?:\/\/[^"\\\s]+/g)) add(m[0], true);
        } catch {
            // Non-fatal: keep regular extraction path.
        }
    }

    // filter: drop obvious logos/icons/svg/tiny
    const isFileExtImage = (u) => /\.(jpe?g|png|webp|avif)(\?|$)/i.test(u);
    const isImageCdnWithoutExt = (u) => /(ik\.imagekit\.io|paperflite\.com\/.*\/images\/|d2uav5q06z9nv6\.cloudfront\.net\/.*\/images\/)/i.test(u);
    const ok = [...urls].filter((u) => (isFileExtImage(u) || isImageCdnWithoutExt(u)) && !/(logo|icon|favicon|sprite|placeholder|avatar|loader|spinner)/i.test(u));
    return ok.map((u) => ({u, hero: hero.has(u)}));
}

/* ----------------------------- processing ------------------------------- */
async function buildJpeg(buf, width) {
    return sharp(buf).rotate().resize({width, withoutEnlargement: true}).jpeg({quality: 82, mozjpeg: true}).toBuffer();
}

async function buildThumbWebp(buf) {
    return sharp(buf).rotate().resize({
        width: 1200,
        height: 900,
        fit: "cover",
        position: "attention",
        withoutEnlargement: true
    }).webp({quality: 80}).toBuffer();
}

async function meta(buf) {
    try {
        return await sharp(buf).metadata();
    } catch {
        return null;
    }
}

async function upload(buf, key, type) {
    if (DRY_RUN) return;
    await s3.send(new PutObjectCommand({Bucket: BUCKET, Key: key, Body: buf, ContentType: type}));
}

/* -------------------------------- main ---------------------------------- */
async function main() {
    let projects = parseProjects(projectsTs);
    if (ONLY_IDS) projects = projects.filter((p) => ONLY_IDS.includes(p.id));
    else if (!ALL) projects = projects.filter((p) => TARGET_IDS.has(p.id));

    console.log(`Mode: ${DRY_RUN ? "DRY-RUN (no upload)" : "UPLOAD"} | projects: ${projects.length}\n`);

    const report = [];
    for (let i = 0; i < projects.length; i += 1) {
        const p = projects[i];
        process.stdout.write(`[${i + 1}/${projects.length}] ${p.id} ... `);
        try {
            const site = await discoverSite(p);
            if (!site) {
                console.log("NO SITE");
                report.push({id: p.id, status: "no-site"});
                continue;
            }

            const cands = imageCandidates(site.html, site.url);
            // download + keep images that are reasonably large (>=800px wide).
            // og/twitter hero images are accepted regardless of size so a validated
            // site never ends up with zero media.
            const good = [];
            for (const c of cands) {
                if (good.length >= 8) break;
                try {
                    const buf = await fetchBuffer(c.u);
                    const md = await meta(buf);
                    const w = md?.width || 0;
                    if (c.hero || w >= 800) good.push({u: c.u, buf, w});
                } catch { /* skip */
                }
            }
            if (good.length === 0) {
                console.log(`site=${site.url} but NO IMAGES`);
                report.push({id: p.id, status: "no-images", site: site.url});
                continue;
            }

            good.sort((a, b) => (b.w || 0) - (a.w || 0));
            const hero = good[0];
            const prefix = `assets2/desarrollos/${p.id}`;

            await upload(await buildJpeg(hero.buf, 2560), `${prefix}/banner.jpg`, "image/jpeg");
            await upload(await buildThumbWebp(hero.buf), `assets2/areas/${p.areaId}/${p.id}.webp`, "image/webp");
            let n = 0;
            for (const g of good) {
                n += 1;
                await upload(await buildJpeg(g.buf, 2200), `${prefix}/image-gallery/image (${n}).jpg`, "image/jpeg");
            }
            console.log(`OK site=${site.url} (${site.source}) images=${good.length}`);
            report.push({id: p.id, status: "ok", site: site.url, source: site.source, images: good.length});
        } catch (e) {
            console.log(`ERR ${e.message}`);
            report.push({id: p.id, status: "error", error: e.message});
        }
    }

    const outDir = resolve(root, "scripts", "_out");
    mkdirSync(outDir, {recursive: true});
    writeFileSync(resolve(outDir, "web-media-report.json"), JSON.stringify(report, null, 2));
    const ok = report.filter((r) => r.status === "ok").length;
    console.log(`\nDone. ok=${ok}/${report.length}. Report: scripts/_out/web-media-report.json`);
}

main().catch((e) => {
    console.error(e);
    process.exit(1);
});

