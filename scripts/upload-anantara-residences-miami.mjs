/* eslint-env node */
/**
 * Upload Anantara Residences Miami media to S3, matching the path conventions
 * derived in src/data/projects.ts for the `anantara-residences-miami` project:
 *
 *   assets2/desarrollos/anantara-residences-miami/image-gallery/image (N).jpg   (gallery + hero + poster)
 *   assets2/desarrollos/anantara-residences-miami/pdfs/hoja.pdf                  (factsheetPdf)
 *   assets2/desarrollos/anantara-residences-miami/pdfs/planos.pdf               (floorplansPdf)
 *   assets2/desarrollos/anantara-residences-miami/pdfs/brochure.pdf             (extra)
 *   assets2/desarrollos/anantara-residences-miami/video.mp4                      (videoUrl)
 *   assets2/desarrollos/anantara-residences-miami/banner.jpg                     (banner)
 *   assets2/areas/edgewater/anantara-residences-miami.webp                       (thumbnail)
 *
 * Prerequisites:
 *   npm i -D @aws-sdk/client-s3 @aws-sdk/lib-storage   (sharp is already a dependency)
 *   A .env.local (or .env) with VITE_AWS_ACCESS_KEY_ID / VITE_AWS_SECRET_ACCESS_KEY
 *
 * Source media: extract the broker zip to a folder and point ANANTARA_SRC at it,
 * e.g. ANANTARA_SRC="/c/Users/donat/Downloads/anantara-extract" node scripts/upload-anantara-residences-miami.mjs
 * The folder is expected to contain the original "Renderings/", "Rack Brochure/",
 * "Purchasers Guide/" sub-folders and the "Anantara Video .mp4" file.
 */
import { createReadStream, existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { Upload } from "@aws-sdk/lib-storage";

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

const REGION = process.env.VITE_AWS_REGION || process.env.S3_REGION || "us-east-1";
const ACCESS_KEY = process.env.VITE_AWS_ACCESS_KEY_ID || process.env.S3_ACCESS_KEY_ID || "";
const SECRET_KEY = process.env.VITE_AWS_SECRET_ACCESS_KEY || process.env.S3_SECRET_ACCESS_KEY || "";
const SESSION_TOKEN = process.env.VITE_AWS_SESSION_TOKEN || undefined;
const BUCKET = process.env.VITE_S3_BUCKET || process.env.S3_BUCKET || "pagina-mama";
// Set S3_ENDPOINT to target an S3-compatible host (e.g. Supabase Storage:
//   https://<project-ref>.supabase.co/storage/v1/s3 ). Leave unset for AWS S3.
const ENDPOINT = process.env.S3_ENDPOINT || undefined;

const ID = "anantara-residences-miami";
const AREA_ID = "edgewater";
const PREFIX = `assets2/desarrollos/${ID}`;
const GALLERY_PREFIX = `${PREFIX}/image-gallery`;
const PDF_PREFIX = `${PREFIX}/pdfs`;
const THUMB_KEY = `assets2/areas/${AREA_ID}/${ID}.webp`;

const SRC = process.env.ANANTARA_SRC || resolve("/c/Users/donat/Downloads/anantara-extract");

if (!ACCESS_KEY || !SECRET_KEY) {
  console.error("Missing VITE_AWS_ACCESS_KEY_ID/VITE_AWS_SECRET_ACCESS_KEY.");
  process.exit(1);
}
if (!existsSync(SRC)) {
  console.error(`Source folder not found: ${SRC}\nSet ANANTARA_SRC to the extracted zip folder.`);
  process.exit(1);
}

const s3 = new S3Client({
  region: REGION,
  ...(ENDPOINT ? { endpoint: ENDPOINT, forcePathStyle: true } : {}),
  credentials: {
    accessKeyId: ACCESS_KEY,
    secretAccessKey: SECRET_KEY,
    ...(SESSION_TOKEN ? { sessionToken: SESSION_TOKEN } : {}),
  },
});

// Ordered gallery — image (1) is also the hero image and video poster.
const GALLERY_SOURCES = [
  "Renderings/Exterior/Hero.jpg",
  "Renderings/Exterior/Exterior.jpg",
  "Renderings/Exterior/Hummingbird.jpg",
  "Renderings/Amenities/Pool.jpg",
  "Renderings/Amenities/Lobby.jpg",
  "Renderings/Amenities/Amenity Deck.jpg",
  "Renderings/Amenities/Garden West.jpg",
  "Renderings/Amenities/Outdoor Amenity Night.jpg",
  "Renderings/Amenities/Garden North.jpg",
  "Renderings/Amenities/Garden Night.jpg",
  "Renderings/Exterior/Condo Dropoff.jpg",
  "Renderings/Amenities/Motor Court.jpg",
];

const PDF_SOURCES = {
  hoja: "Rack Brochure/Rack Brochure.pdf",
  planos: "Purchasers Guide/Purchasers Guide.pdf",
  brochure: "Rack Brochure/Rack Brochure.pdf",
};

const VIDEO_SOURCE = "Anantara Video .mp4";

async function putBuffer(buffer, key, contentType) {
  await s3.send(new PutObjectCommand({ Bucket: BUCKET, Key: key, Body: buffer, ContentType: contentType }));
}

async function putStream(stream, key, contentType) {
  const upload = new Upload({
    client: s3,
    params: { Bucket: BUCKET, Key: key, Body: stream, ContentType: contentType },
    queueSize: 4,
    partSize: 8 * 1024 * 1024,
  });
  await upload.done();
}

async function main() {
  const uploaded = [];
  const skipped = [];

  console.log(`Uploading ${ID} media to s3://${BUCKET}/${PREFIX}\nSource: ${SRC}\n`);

  // Gallery (optimized JPEG)
  let index = 1;
  for (const rel of GALLERY_SOURCES) {
    const file = resolve(SRC, rel);
    if (!existsSync(file)) {
      skipped.push(`Missing rendering: ${rel}`);
      continue;
    }
    const jpg = await sharp(file).rotate().resize({ width: 2200, withoutEnlargement: true }).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
    const key = `${GALLERY_PREFIX}/image (${index}).jpg`;
    await putBuffer(jpg, key, "image/jpeg");
    uploaded.push(key);
    index += 1;
  }

  // Banner (from the hero rendering)
  const heroFile = resolve(SRC, GALLERY_SOURCES[0]);
  if (existsSync(heroFile)) {
    const banner = await sharp(heroFile).rotate().resize({ width: 2400, withoutEnlargement: true }).jpeg({ quality: 84, mozjpeg: true }).toBuffer();
    await putBuffer(banner, `${PREFIX}/banner.jpg`, "image/jpeg");
    uploaded.push(`${PREFIX}/banner.jpg`);

    // Area thumbnail (WEBP)
    const thumb = await sharp(heroFile).rotate().resize({ width: 1000, height: 750, fit: "cover" }).webp({ quality: 80 }).toBuffer();
    await putBuffer(thumb, THUMB_KEY, "image/webp");
    uploaded.push(THUMB_KEY);
  } else {
    skipped.push("Missing hero rendering for banner/thumbnail");
  }

  // PDFs
  for (const [name, rel] of Object.entries(PDF_SOURCES)) {
    const file = resolve(SRC, rel);
    if (!existsSync(file)) {
      skipped.push(`Missing PDF (${name}): ${rel}`);
      continue;
    }
    await putBuffer(readFileSync(file), `${PDF_PREFIX}/${name}.pdf`, "application/pdf");
    uploaded.push(`${PDF_PREFIX}/${name}.pdf`);
  }

  // Video (streamed)
  const videoFile = resolve(SRC, VIDEO_SOURCE);
  if (existsSync(videoFile)) {
    console.log("Uploading video (this may take a while)…");
    await putStream(createReadStream(videoFile), `${PREFIX}/video.mp4`, "video/mp4");
    uploaded.push(`${PREFIX}/video.mp4`);
  } else {
    skipped.push(`Missing video: ${VIDEO_SOURCE} (extract the full zip into ANANTARA_SRC)`);
  }

  console.log("\nUploaded keys:");
  for (const key of uploaded) console.log(` - ${key}`);
  if (skipped.length) {
    console.log("\nSkipped:");
    for (const s of skipped) console.log(` - ${s}`);
  }
  console.log(`\nGallery images uploaded: ${uploaded.filter((k) => k.includes("/image-gallery/")).length}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

