import {mediaUrl} from '../config/media';
import {useEffect, useState} from 'react';
import {hasCuratedMediaOverride} from '../data/media';
import type {Area, Project} from '../data/types';

/**
 * Runtime media validation & discovery against the live S3 bucket.
 *
 * Pages render instantly from the build-time manifest (src/data/media-manifest.ts),
 * then these hooks probe the bucket in the background and adjust the UI:
 *  - media that was deleted (or is broken/tiny) disappears from the page
 *  - photos, a video, or PDFs uploaded *after* the last build appear automatically
 *
 * Probes are cheap HEAD requests (the bucket allows GET/HEAD CORS). If the
 * network or CORS fails, the build-time manifest values are kept as-is.
 */

const S3_BASE = mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2');

// Same quality thresholds as scripts/generate-media-manifest.mjs.
const MIN_IMAGE_BYTES = 5 * 1024;
const MIN_PDF_BYTES = 1024;
const MIN_VIDEO_BYTES = 1024 * 1024;

const GALLERY_EXTENSIONS = ['jpg', 'jpeg', 'webp', 'png', 'JPG', 'JPEG'];
const FACTSHEET_NAMES = ['hoja.pdf', 'brochure.pdf', 'ficha.pdf'];
const FLOORPLAN_NAMES = ['planos.pdf', 'floorplans.pdf'];
const MAX_DISCOVERED_IMAGES = 60;

/**
 * HEAD-probe a URL. Returns the object size when it exists, `null` when it is
 * confirmed missing, and `undefined` when the probe itself failed (offline,
 * CORS…) — in which case callers keep the build-time value.
 */
async function probe(url: string, signal: AbortSignal): Promise<number | null | undefined> {
    try {
        const res = await fetch(url, {method: 'HEAD', signal});
        if (!res.ok) return null;
        return Number(res.headers.get('content-length') ?? '0');
    } catch {
        return undefined;
    }
}

/** Keep only URLs that are confirmed to exist and pass the size threshold. */
async function validateUrls(urls: string[], minBytes: number, signal: AbortSignal): Promise<string[]> {
    const sizes = await Promise.all(urls.map((url) => probe(url, signal)));
    return urls.filter((_, i) => {
        const size = sizes[i];
        if (size === undefined) return true; // probe failed → trust the manifest
        return size !== null && size >= minBytes;
    });
}

/** Find `image (N).ext` files beyond what the manifest knows about. */
async function discoverGalleryImages(projectId: string, fromIndex: number, signal: AbortSignal): Promise<string[]> {
    const found: string[] = [];
    for (let n = fromIndex; n <= MAX_DISCOVERED_IMAGES; n += 1) {
        let hit: string | null = null;
        for (const ext of GALLERY_EXTENSIONS) {
            const url = `${S3_BASE}/desarrollos/${projectId}/image-gallery/image (${n}).${ext}`;
            const size = await probe(url, signal);
            if (size === undefined) return found; // probing unavailable → stop
            if (size !== null && size >= MIN_IMAGE_BYTES) {
                hit = url;
                break;
            }
        }
        if (!hit) break; // first gap ends the sequence
        found.push(hit);
    }
    return found;
}

/** Pick the first existing PDF from a preference-ordered list of names. */
async function discoverPdf(projectId: string, names: string[], signal: AbortSignal): Promise<string> {
    for (const name of names) {
        const url = `${S3_BASE}/desarrollos/${projectId}/pdfs/${name}`;
        const size = await probe(url, signal);
        if (size === undefined) return '';
        if (size !== null && size >= MIN_PDF_BYTES) return url;
    }
    return '';
}

export interface LiveProjectMedia {
    gallery: string[];
    videoUrl: string;
    factsheetPdf: string;
    floorplansPdf: string;
}

/**
 * Live view of a project's gallery/video/documents. Starts from the manifest
 * values already resolved on `project`, then revalidates against S3.
 */
export function useLiveProjectMedia(project: Project): LiveProjectMedia {
    const [media, setMedia] = useState<LiveProjectMedia>(() => ({
        gallery: project.gallery ?? [],
        videoUrl: project.videoUrl ?? '',
        factsheetPdf: project.factsheetPdf ?? '',
        floorplansPdf: project.floorplansPdf ?? '',
    }));

    useEffect(() => {
        setMedia({
            gallery: project.gallery ?? [],
            videoUrl: project.videoUrl ?? '',
            factsheetPdf: project.factsheetPdf ?? '',
            floorplansPdf: project.floorplansPdf ?? '',
        });

        // Projects whose bucket media was rejected keep exactly the curated set:
        // probing S3 here would hand back the imagery the override removed.
        if (hasCuratedMediaOverride(project.id)) return;

        const controller = new AbortController();
        const {signal} = controller;

        (async () => {
            const manifestGallery = project.gallery ?? [];

            // 1. Validate the known gallery, then look for newly-uploaded images
            //    numbered after the highest one the manifest knows about.
            const validGallery = await validateUrls(manifestGallery, MIN_IMAGE_BYTES, signal);
            const highestKnown = manifestGallery.reduce((max, url) => {
                const n = Number(/\((\d+)\)/.exec(url)?.[1] ?? 0);
                return Math.max(max, n);
            }, 0);
            const discovered = await discoverGalleryImages(project.id, highestKnown + 1, signal);
            const gallery = [...validGallery, ...discovered];

            // 2. Video: validate the known one, or discover a newly-uploaded video.mp4.
            let videoUrl = project.videoUrl ?? '';
            const videoProbe = await probe(videoUrl || `${S3_BASE}/desarrollos/${project.id}/video.mp4`, signal);
            if (videoProbe !== undefined) {
                videoUrl = videoProbe !== null && videoProbe >= MIN_VIDEO_BYTES
                    ? (videoUrl || `${S3_BASE}/desarrollos/${project.id}/video.mp4`)
                    : '';
            }

            // 3. Documents: re-resolve from the live bucket (also finds new uploads).
            const factsheetPdf = (await discoverPdf(project.id, FACTSHEET_NAMES, signal)) || (project.factsheetPdf ?? '');
            const floorplansPdf = (await discoverPdf(project.id, FLOORPLAN_NAMES, signal)) || (project.floorplansPdf ?? '');

            if (!signal.aborted) setMedia({gallery, videoUrl, factsheetPdf, floorplansPdf});
        })().catch(() => { /* keep manifest values */
        });

        return () => controller.abort();
    }, [project.id]); // eslint-disable-line react-hooks/exhaustive-deps

    return media;
}

/** Live view of an area's carousel gallery: drops images that no longer exist. */
export function useLiveAreaGallery(area: Area): string[] {
    const [gallery, setGallery] = useState<string[]>(() => area.gallery ?? []);

    useEffect(() => {
        setGallery(area.gallery ?? []);

        const controller = new AbortController();
        (async () => {
            const valid = await validateUrls(area.gallery ?? [], MIN_IMAGE_BYTES, controller.signal);
            if (!controller.signal.aborted) setGallery(valid);
        })().catch(() => { /* keep manifest values */
        });

        return () => controller.abort();
    }, [area.id]); // eslint-disable-line react-hooks/exhaustive-deps

    return gallery;
}
