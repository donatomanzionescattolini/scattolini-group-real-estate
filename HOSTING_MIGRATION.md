# Media Hosting Migration (off AWS S3)

All site media (images, video, PDFs) used to be served from the AWS S3 bucket
`pagina-mama`. That account is closed, so the codebase has been refactored to
serve media from **any** host via a single environment variable.

## What changed in the code

- New module `src/data/media.ts` exposes `MEDIA_BASE` / `ASSETS_BASE`, driven by
  `VITE_MEDIA_BASE_URL` (falls back to the legacy S3 URL if unset).
- Every hardcoded S3 URL (`projects.ts`, `areas.ts`, `agents.ts`, `HomePage`,
  `TeamPage`, `HeroSection`, `PageMeta`, `JsonLd`, `index.html`) now derives from
  that base. **Asset paths are unchanged** (`assets2/desarrollos/…`, etc.).
- `vite.config.ts` injects the base into `index.html` and the service-worker
  image cache rule, so caching follows whatever host you configure.
- Upload scripts (`scripts/upload-*.mjs`) accept `S3_ENDPOINT` so they can push to
  any S3-compatible host (e.g. Supabase Storage) instead of AWS.

## Important: the media files still need to be re-hosted

The code is now portable, but the original files lived only on the closed S3
bucket. You must place the existing `assets2/` folder tree onto a new host. If you
have a backup of the bucket, upload it as-is (keep the same paths). If not, media
will need to be re-collected per project.

## Recommended: Supabase Storage (already configured in this repo)

1. In the Supabase dashboard, create a **public** bucket named `media`.
2. Upload the `assets2/` tree into it (preserving paths), or use the S3 protocol:
   - Storage → S3 Connection → create access keys.
   - In `.env` set:
     ```
     S3_ENDPOINT=https://<project-ref>.supabase.co/storage/v1/s3
     S3_REGION=<project-region>
     S3_ACCESS_KEY_ID=<key>
     S3_SECRET_ACCESS_KEY=<secret>
     S3_BUCKET=media
     ```
   - Run an upload script, e.g.:
     ```
     ANANTARA_SRC="/path/to/extracted/zip" node scripts/upload-anantara-residences-miami.mjs
     ```
3. Point the site at the public bucket URL. In Vercel (and local `.env`):
   ```
   VITE_MEDIA_BASE_URL=https://<project-ref>.supabase.co/storage/v1/object/public/media
   ```
4. Redeploy. Done — no code changes required.

> Note: Supabase's free tier includes 1 GB storage. The large brand videos
> (~500 MB each) may exceed it; consider Cloudflare R2 (10 GB free, no egress
> fees) for video and Supabase for images, or a paid tier. Either way, just set
> `VITE_MEDIA_BASE_URL` to the chosen origin.

## Alternative hosts

Any static/object host works — set `VITE_MEDIA_BASE_URL` to its public origin:
- **Cloudflare R2** + a custom domain (great for video, no egress fees).
- **Bunny.net** Storage + CDN.
- A custom CDN domain like `https://media.scattolinigroup.com`.

