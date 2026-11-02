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

R2 custom domains require an active Cloudflare DNS zone. Keep domain registration at GoDaddy if desired. Before moving nameservers, export and compare all current DNS records (including MX, TXT, DKIM, DMARC, verification records, and website records), then keep the Vercel website records DNS-only. Add the dedicated media domain through R2 custom-domain configuration. Do not use the rate-limited r2.dev development URL as the permanent production endpoint.

Builds with a custom media host use the committed manifest rather than requiring AWS access. Regenerate the media manifest when adding new filename patterns; runtime discovery covers the documented sequential gallery and video/PDF paths.

Release only after the complete object inventory and public delivery tests pass. Stage a production deployment without assigning domains, verify it, then promote it. Keep S3 until migration verification is complete.
