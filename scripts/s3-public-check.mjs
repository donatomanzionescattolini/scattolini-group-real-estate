/**
 * s3-public-check.mjs
 * Tests whether known S3 objects are publicly readable over plain HTTP
 * (no AWS credentials). Writes results to scripts/_publiccheck.txt.
 */
import {writeFileSync} from "fs";

const BASE = "https://pagina-mama.s3.amazonaws.com";
const KEYS = [
    "assets2/elda/elda.jpg",
    "assets2/video-homepage.mp4",
    "assets2/desarrollos/AriaReserve/banner.jpg",
    "assets2/desarrollos/alba-palm-beach/image-gallery/image (1).jpg",
    "assets2/desarrollos/alba-palm-beach/banner.jpg",
    "assets2/areas/west-palm-beach/alba-palm-beach.webp",
    "assets2/asociados/backgroundImage.jpg",
];

async function head(key) {
    const url = `${BASE}/${encodeURI(key)}`;
    try {
        const res = await fetch(url, {method: "HEAD"});
        return `${res.status} ${res.statusText.padEnd(14)} ${(
            res.headers.get("content-length") || "?"
        ).padStart(10)} B  ${key}`;
    } catch (e) {
        return `ERR ${e.message}  ${key}`;
    }
}

// Also test whether the bucket allows anonymous LIST (ListBucket)
async function listTest() {
    const url = `${BASE}/?list-type=2&max-keys=5`;
    try {
        const res = await fetch(url);
        const body = await res.text();
        return `LIST ${res.status}: ${body.slice(0, 200).replace(/\n/g, " ")}`;
    } catch (e) {
        return `LIST ERR ${e.message}`;
    }
}

const lines = [];
for (const k of KEYS) lines.push(await head(k));
lines.push("");
lines.push(await listTest());
writeFileSync("scripts/_publiccheck.txt", lines.join("\n"));
console.log(lines.join("\n"));

