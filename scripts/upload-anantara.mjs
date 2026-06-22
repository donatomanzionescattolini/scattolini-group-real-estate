/* eslint-env node */
//
// Uploads Anantara Residences Miami media (renderings + PDFs) to S3 so the
// project page at /projects/anantara renders with real imagery.
//
// Source files are the local "anantara-extract" folder the developer received.
// Point SOURCE_DIR at it (defaults to ~/Downloads/anantara-extract):
//
//   SOURCE_DIR="C:\\Users\\donat\\Downloads\\anantara-extract" node scripts/upload-anantara.mjs
//
// Requires AWS credentials (same convention as the other upload-* scripts):
//   VITE_AWS_ACCESS_KEY_ID / VITE_AWS_SECRET_ACCESS_KEY (or the AWS_* names)
// in a local .env / .env.local, plus the @aws-sdk/client-s3 package:
//   npm i -D @aws-sdk/client-s3 --legacy-peer-deps
//
// Large renderings are resized + re-encoded with sharp before upload so the
// site stays fast (originals here run up to ~70 MB each).

import { readFileSync, existsSync } from "node:fs";
import { resolve, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { homedir } from "node:os";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import sharp from "sharp";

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

const REGION = process.env.AWS_REGION || process.env.VITE_AWS_REGION || "us-east-1";
const ACCESS_KEY = process.env.AWS_ACCESS_KEY_ID || process.env.VITE_AWS_ACCESS_KEY_ID || "";
const SECRET_KEY = process.env.AWS_SECRET_ACCESS_KEY || process.env.VITE_AWS_SECRET_ACCESS_KEY || "";
const SESSION_TOKEN = process.env.AWS_SESSION_TOKEN || process.env.VITE_AWS_SESSION_TOKEN || undefined;
const BUCKET = process.env.S3_BUCKET || process.env.VITE_S3_BUCKET || "pagina-mama";

const PROJECT_ID = "anantara";
const AREA_ID = "edgewater";
const PREFIX = `assets2/desarrollos/${PROJECT_ID}`;
const GALLERY_PREFIX = `${PREFIX}/image-gallery`;
const PDF_PREFIX = `${PREFIX}/pdfs`;
const THUMB_KEY = `assets2/areas/${AREA_ID}/${PROJECT_ID}.webp`;

const SOURCE_DIR = (() => {
  const candidates = [
    process.env.SOURCE_DIR,
    join(homedir(), "Downloads", "anantara-extract"),
    resolve(root, "anantara-extract"),
  ].filter(Boolean);
  return candidates.find((p) => existsSync(p)) || candidates[candidates.length - 1];
})();

// Banner / thumbnail / gallery come from the Renderings folder. Order matters:
// the first gallery image doubles as the project hero (image (1).jpg).
const BANNER_SRC = "Renderings/Exterior/Hero.jpg";
const THUMB_SRC = "Renderings/Exterior/Exterior.jpg";
const GALLERY_SRCS = [
  "Renderings/Exterior/Hero.jpg",
  "Renderings/Exterior/Exterior.jpg",
  "Renderings/Amenities/Pool.jpg",
  "Renderings/Amenities/Amenity Deck.jpg",
  "Renderings/Amenities/Lobby.jpg",
  "Renderings/Amenities/Garden West.jpg",
  "Renderings/Exterior/Hummingbird.jpg",
  "Renderings/Amenities/Outdoor Amenity Night.jpg",
  "Renderings/Amenities/Garden Night.jpg",
  "Renderings/Amenities/Garden North.jpg",
  "Renderings/Exterior/Condo Dropoff.jpg",
  "Renderings/Amenities/Motor Court.jpg",
];

// PDFs surfaced on the project detail page (factsheet = hoja, floorplans = planos).
const PDF_SRCS = {
  hoja: "Rack Brochure/Rack Brochure.pdf",
};

if (!ACCESS_KEY || !SECRET_KEY) {
  console.error("Missing AWS credentials (VITE_AWS_ACCESS_KEY_ID / VITE_AWS_SECRET_ACCESS_KEY).");
  process.exit(1);
}

const s3 = new S3Client({
  region: REGION,
  credentials: {
    accessKeyId: ACCESS_KEY,
    secretAccessKey: SECRET_KEY,
    ...(SESSION_TOKEN ? { sessionToken: SESSION_TOKEN } : {}),
  },
});

async function upload(buffer, key, contentType) {
  await s3.send(
    new PutObjectCommand({ Bucket: BUCKET, Key: key, Body: buffer, ContentType: contentType })
  );
}

async function optimizeJpeg(absPath, maxWidth) {
  return sharp(absPath)
    .rotate()
    .resize({ width: maxWidth, withoutEnlargement: true })
    .jpeg({ quality: 82, mozjpeg: true })
    .toBuffer();
}

async function main() {
  if (!existsSync(SOURCE_DIR)) {
    console.error(`Source folder not found: ${SOURCE_DIR}\nSet SOURCE_DIR to the anantara-extract directory.`);
    process.exit(1);
  }

  console.log(`Source : ${SOURCE_DIR}`);
  console.log(`Target : s3://${BUCKET}/${PREFIX}\n`);

  const uploaded = [];
  const skipped = [];
  const src = (rel) => join(SOURCE_DIR, rel);

  // Thumbnail (webp) — used by project cards and the area page.
  if (existsSync(src(THUMB_SRC))) {
    const buf = await sharp(src(THUMB_SRC)).rotate().resize({ width: 1200, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
    await upload(buf, THUMB_KEY, "image/webp");
    uploaded.push(THUMB_KEY);
  } else {
    skipped.push(`Missing thumbnail source: ${THUMB_SRC}`);
  }

  // Banner.
  if (existsSync(src(BANNER_SRC))) {
    const buf = await optimizeJpeg(src(BANNER_SRC), 2560);
    await upload(buf, `${PREFIX}/banner.jpg`, "image/jpeg");
    uploaded.push(`${PREFIX}/banner.jpg`);
  } else {
    skipped.push(`Missing banner source: ${BANNER_SRC}`);
  }

  // Gallery — image (1).jpg, image (2).jpg, …
  let index = 1;
  for (const rel of GALLERY_SRCS) {
    if (!existsSync(src(rel))) {
      skipped.push(`Missing gallery source: ${rel}`);
      continue;
    }
    const buf = await optimizeJpeg(src(rel), 2400);
    const key = `${GALLERY_PREFIX}/image (${index}).jpg`;
    await upload(buf, key, "image/jpeg");
    uploaded.push(key);
    index += 1;
  }

  // PDFs (uploaded as-is).
  for (const [name, rel] of Object.entries(PDF_SRCS)) {
    if (!existsSync(src(rel))) {
      skipped.push(`Missing PDF source (${name}): ${rel}`);
      continue;
    }
    await upload(readFileSync(src(rel)), `${PDF_PREFIX}/${name}.pdf`, "application/pdf");
    uploaded.push(`${PDF_PREFIX}/${name}.pdf`);
  }

  console.log("Uploaded:");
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
