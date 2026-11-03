# Hosted media migration

Destination: Cloudflare R2 Standard bucket `pagina-mama`, account `69a92a69a7ccdc5cd4e0a56960543ac3`.

The website remains on Vercel. Set `VITE_MEDIA_BASE_URL` to the verified public bucket root (without `/assets2`) in both production and preview. Existing static media, metadata, discovery requests, HTML preconnect hints, service-worker cache matching, and saved content S3 URLs use this override. Without it, the existing S3 host remains the default. External images and `/images/` assets remain unchanged.

Server-only editor settings:

- MEDIA_STORAGE_ENDPOINT
- MEDIA_STORAGE_REGION (`auto` for R2)
- MEDIA_STORAGE_BUCKET
- MEDIA_STORAGE_ACCESS_KEY_ID (Secret)
- MEDIA_STORAGE_SECRET_ACCESS_KEY (Secret)
- MEDIA_PUBLIC_BASE_URL (the same public bucket root)

The editor requests short-lived signed PUT URLs from `/api/s3`. Firebase sign-in is required, and the API validates the session before listing, authorizing uploads, or deleting media. Firebase must be configured for editor functionality. Storage keys are never included in the client bundle.

Configure bucket CORS for GET/HEAD from the websites and PUT from the editor origins. Expose Content-Length, Content-Range, Accept-Ranges and ETag. Preserve the existing object paths and Content-Type values. Verify video Range requests and PDFs before switching production.

Production media root: `https://pagina-mama-media.donato-manz-sc.workers.dev`. GoDaddy remains the DNS provider; do not change nameservers. The Cloudflare Worker uses the `MEDIA` R2 binding to `pagina-mama`. Its source is in `deploy/r2-media-worker.mjs`; deploy it through Cloudflare Workers. It permits GET/HEAD/OPTIONS only, supports byte ranges for video seeking, and does not expose bucket listings or credentials. The Workers free plan has a shared account limit of 100,000 requests/day; exceeding this can interrupt delivery. A paid Workers upgrade requires separate approval. R2 billing remains usage based.

A future custom media domain can be discussed separately. The rate-limited r2.dev endpoint is not used.

Builds with a custom media host use the committed manifest rather than requiring AWS access. Regenerate the media manifest when adding new filename patterns; runtime discovery covers the documented sequential gallery and video/PDF paths.

Release only after the complete object inventory and public delivery tests pass. Stage a production deployment without assigning domains, verify it, then promote it. Keep S3 until migration verification is complete.
