/**
 * Centralized media host.
 *
 * Historically all images/video/PDFs were served from an AWS S3 bucket
 * (`pagina-mama`). That account is no longer available, so the host is now
 * configurable through a single environment variable, letting us point the
 * whole site at any provider (Supabase Storage, Cloudflare R2, Bunny, etc.)
 * by changing ONE value — no code edits required.
 *
 * Set `VITE_MEDIA_BASE_URL` (in `.env` / Vercel env) to the new origin, e.g.
 *   https://<project-ref>.supabase.co/storage/v1/object/public/media
 *   https://media.scattolinigroup.com           (custom CDN domain)
 *
 * The asset *paths* (assets2/desarrollos/…, assets2/areas/…) stay identical,
 * so migrating media is a straight copy of the existing folder tree.
 */
const DEFAULT_MEDIA_BASE = 'https://pagina-mama.s3.amazonaws.com';

/** Root origin (no trailing slash) for all remotely hosted media. */
export const MEDIA_BASE = (import.meta.env.VITE_MEDIA_BASE_URL || DEFAULT_MEDIA_BASE).replace(/\/+$/, '');

/** Base for everything under the shared `assets2/` tree. */
export const ASSETS_BASE = `${MEDIA_BASE}/assets2`;

/** Build a fully-qualified media URL from an `assets2`-relative path. */
export function mediaUrl(path: string): string {
  return `${ASSETS_BASE}/${path.replace(/^\/+/, '')}`;
}

