/**
 * wayback-check.mjs
 * Checks the Internet Archive (Wayback Machine) for snapshots of known
 * S3 asset URLs that were previously public. Writes scripts/_wayback.txt.
 */
import {writeFileSync} from "fs";

const BASE = "https://pagina-mama.s3.amazonaws.com";
const KEYS = [
    "assets2/elda/elda.jpg",
    "assets2/video-homepage.mp4",
    "assets2/desarrollos/AriaReserve/banner.jpg",
    "assets2/desarrollos/alba-palm-beach/banner.jpg",
    "assets2/asociados/backgroundImage.jpg",
];

async function check(key) {
    const target = `${BASE}/${encodeURI(key)}`;
    const api = `https://archive.org/wayback/available?url=${encodeURIComponent(target)}`;
    try {
        const res = await fetch(api);
        const json = await res.json();
        const snap = json?.archived_snapshots?.closest;
        if (snap?.available) return `ARCHIVED ${snap.timestamp}  ${snap.url}`;
        return `none       ${key}`;
    } catch (e) {
        return `ERR ${e.message}  ${key}`;
    }
}

const lines = [];
for (const k of KEYS) lines.push(await check(k));
writeFileSync("scripts/_wayback.txt", lines.join("\n"));
console.log(lines.join("\n"));

