import {areaMedia, desarrolloMedia} from './media-manifest';

const S3_BASE = 'https://pagina-mama.s3.amazonaws.com/assets2';

const desarrolloUrl = (dir: string, file: string) => `${S3_BASE}/desarrollos/${dir}/${file}`;
const desarrolloGalleryUrl = (dir: string, file: string) => `${S3_BASE}/desarrollos/${dir}/image-gallery/${file}`;
const desarrolloPdfUrl = (dir: string, file: string) => `${S3_BASE}/desarrollos/${dir}/pdfs/${file}`;
const areaUrl = (dir: string, file: string) => `${S3_BASE}/areas/${dir}/${file}`;

export interface ResolvedProjectMedia {
    /** Hero/banner image — always resolves to a real file (falls back to area imagery). */
    image: string;
    /** Card thumbnail — always resolves to a real file. */
    thumbnail: string;
    /** Verified gallery images; empty when the project has none (section is hidden). */
    gallery: string[];
    /** Empty string when the document doesn't exist (block is hidden). */
    factsheetPdf: string;
    floorplansPdf: string;
    /** Empty string when there is no (working) video (section is hidden). */
    videoUrl: string;
}

export interface ResolvedAreaMedia {
    image: string;
    bannerImage: string;
    gallery: string[];
}

/** Site-wide last-resort imagery, verified to exist on S3. */
const DEFAULT_AREA = areaMedia['downtown'];
const DEFAULT_IMAGE = DEFAULT_AREA?.banner ? areaUrl('downtown', DEFAULT_AREA.banner) : '';

function areaFallbackImage(areaId: string): string {
    const area = areaMedia[areaId];
    if (area?.banner) return areaUrl(areaId, area.banner);
    if (area?.carousel?.length) return areaUrl(areaId, area.carousel[0]);
    if (area?.thumbnail) return areaUrl(areaId, area.thumbnail);
    return DEFAULT_IMAGE;
}

/**
 * Resolve all media for a project against the verified S3 manifest.
 * Every returned URL is guaranteed to exist; optional media resolves to ''
 * (or [] for the gallery) so pages can simply hide the corresponding block.
 */
export function resolveProjectMedia(projectId: string, areaId: string): ResolvedProjectMedia {
    const media = desarrolloMedia[projectId];
    const area = areaMedia[areaId];

    const gallery = (media?.gallery ?? []).map((file) => desarrolloGalleryUrl(projectId, file));
    const banner = media?.banner ? desarrolloUrl(projectId, media.banner) : '';

    const image = banner || gallery[0] || areaFallbackImage(areaId);

    const areaThumb = area?.projectThumbs?.[projectId] ? areaUrl(areaId, area.projectThumbs[projectId]) : '';
    const ownThumb = media?.thumbnail ? desarrolloUrl(projectId, media.thumbnail) : '';
    const thumbnail = ownThumb || areaThumb || banner || gallery[0] || areaFallbackImage(areaId);

    return {
        image,
        thumbnail,
        gallery,
        factsheetPdf: media?.factsheetPdf ? desarrolloPdfUrl(projectId, media.factsheetPdf) : '',
        floorplansPdf: media?.floorplansPdf ? desarrolloPdfUrl(projectId, media.floorplansPdf) : '',
        videoUrl: media?.video ? desarrolloUrl(projectId, media.video) : '',
    };
}

/** Resolve an area's banner, thumbnail, and carousel gallery from the verified manifest. */
export function resolveAreaMedia(areaId: string): ResolvedAreaMedia {
    const area = areaMedia[areaId];
    const carousel = (area?.carousel ?? []).map((file) => areaUrl(areaId, file));
    const banner = area?.banner ? areaUrl(areaId, area.banner) : '';
    const thumbnail = area?.thumbnail ? areaUrl(areaId, area.thumbnail) : '';

    return {
        image: thumbnail || banner || carousel[0] || DEFAULT_IMAGE,
        bannerImage: banner || carousel[0] || thumbnail || DEFAULT_IMAGE,
        gallery: carousel,
    };
}
