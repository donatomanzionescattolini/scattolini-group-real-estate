# SEO & Indexing Inventory Audit — 2026-09-07

## Executive summary

The site content inventory has outgrown the hand-maintained sitemap. The application currently defines **50 areas**, **131 projects**, and **4 published seed blog posts**, plus 7 static public routes. The checked-in sitemap contains only **27 area URLs** and is therefore missing 23 area pages that already exist in the application. Project coverage has also drifted; for example, `andare-residences` exists in `projects.ts` but has no corresponding checked-in sitemap URL.

This PR removes the hand-maintained sitemap as a source of truth. The sitemap is now generated from `areas.ts`, `projects.ts`, `blog.ts`, and `generated-posts.json` before local development and production builds.

## Inventory

| Content type | Current source-of-truth count | Indexing status before this PR |
| --- | ---: | --- |
| Static public pages | 7 | Present in sitemap |
| Area pages | 50 | Only 27 present in sitemap |
| Project pages | 131 | Hand-maintained and incomplete |
| Blog posts | 4 seed + 0 generated | Seed posts present; generated posts could drift later |

### Eight-area expansion status

The earlier eight-area expansion is now substantially complete in application content:

- North Beach — published
- Brickell Key — published
- Bal Harbour — published
- Hallandale-Hollywood — published
- Surfside — published
- South Beach — published
- Fisher Island — published
- **North Miami — not published**

North Miami already has media/upload support and a media-manifest entry, but there is no `north-miami` record in `areas.ts` and no project currently linked to an `areaId` of `north-miami`. It should remain out of the sitemap until a real area page is added.

## Findings and remediation

### 1. Sitemap/content drift — high priority

**Finding:** `public/sitemap.xml` is manually maintained and no longer matches the content inventory.

**Fix:** Added `scripts/generate-sitemap.mjs`, which derives sitemap URLs from the actual area, project, and blog data. It runs automatically before `npm run dev` and `npm run build`, and can also be run with `npm run seo:sitemap`.

### 2. Canonical host mismatch — high priority

**Finding:** Runtime canonical metadata and `robots.txt` use `https://www.scattolinigroup.com`, while the checked-in sitemap uses `https://scattolinigroup.com`.

**Fix:** Generated sitemap URLs use the same `www` canonical host as runtime metadata and `robots.txt`.

### 3. Invalid same-URL hreflang — high priority

**Finding:** English, Spanish, and x-default `hreflang` tags all point to the same URL because language switching is client-side.

**Fix:** Removed `hreflang` output until distinct crawlable language URLs exist. If the site later adopts `/en/...` and `/es/...` routes (or equivalent), reciprocal hreflang can be restored correctly.

### 4. Nonexistent dynamic slugs could be marked indexable — high priority

**Finding:** Any pathname beginning with `/projects/`, `/areas/`, or `/blog/` was treated as a known/indexable route, even when no matching content record existed.

**Fix:** Dynamic routes are now indexable only when the project, area, or blog ID resolves to real content. Unknown slugs receive `noindex, follow`.

### 5. Generic detail-page meta descriptions — medium priority

**Finding:** Project, area, and blog detail pages used generic translation strings for their meta descriptions.

**Fix:** Project pages now use their localized project description, area pages use their localized area description, and blog posts use their localized excerpt.

### 6. Relative social-preview image URLs — medium priority

**Finding:** Some project images can be relative URLs, which can produce invalid or unreliable Open Graph/Twitter preview images.

**Fix:** Social-preview image URLs are normalized to absolute URLs against the canonical site origin.

### 7. SPA rendering remains an indexing limitation — follow-up

The site is a Vite/React SPA and Vercel rewrites public routes to `index.html`. Page-specific title, canonical, robots, Open Graph, and structured data are applied client-side. Modern Google rendering can process JavaScript, but non-rendering crawlers and social preview bots may see only the generic HTML shell.

**Recommended follow-up:** evaluate prerendering or server-side rendering for public area, project, and blog routes. This is a larger architectural change and is intentionally outside this focused PR.

## Crawl configuration

`robots.txt` is generally healthy: public content is allowed, admin/editor/API paths are disallowed, and the sitemap is declared on the canonical `www` host. No crawl-blocking issue was found there.

## Remaining decisions / follow-ups

1. Add and review a real North Miami area record before making it indexable.
2. Review Google Search Console and Bing Webmaster Tools coverage after deployment; repository inspection cannot show authoritative engine-side indexed/excluded counts.
3. Decide whether bilingual SEO warrants distinct English and Spanish URLs. If yes, introduce language-specific routing and reciprocal hreflang.
4. Consider prerendering/SSR for public detail pages so metadata and content are present in the initial HTML response.
5. Re-submit the regenerated sitemap in Search Console/Bing after the PR is deployed.

## Verification commands

```bash
npm run seo:sitemap
npm run build
npm run lint
```

The sitemap generator also rejects duplicate area, project, or blog IDs, preventing duplicate sitemap URLs from silently entering the build.
