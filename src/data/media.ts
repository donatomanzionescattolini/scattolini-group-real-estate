import {mediaUrl} from '../config/media';
import {areaMedia, desarrolloMedia} from './media-manifest';

const S3_BASE = mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2');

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

/**
 * Media a project carries in its own seed: photography curated by hand (often
 * from the developer's own site) for projects the S3 bucket has nothing for.
 */
export type CuratedProjectMedia = Partial<ResolvedProjectMedia>;

/**
 * Projects whose bucket media misrepresents them — a neighbourhood aerial or a
 * washed-out elevation drawing where the building itself should be. Their seed
 * media replaces the manifest rather than sitting behind it, so a manifest
 * regeneration cannot put the wrong imagery back on the page.
 */
const CURATED_OVERRIDES = new Set([
    // Bucket holds a North Beach location aerial plus stock beach photography.
    'nobe-parc-residences',
    // Bucket holds a near-white elevation drawing (already pulled once by hand).
    'koya-bay',
    // Bucket banner should be replaced by gallery photo 1 for the live hero.
    'vista-harbor',
    // The S3 bucket is suspended; these use copies recovered from the local
    // upload caches and served from /public/images/projects.
    '619-brickell',
    'cove-residences',
    'anantara',
    'palm-tree-residences',
    'botanic-residences',
    'plazelle',
    '21-hollywood',
]);

/**
 * True when a project's bucket media has been rejected in favour of curated
 * imagery. Runtime discovery must skip these projects, or it would re-add the
 * very files the override exists to keep off the page.
 */
export function hasCuratedMediaOverride(projectId: string): boolean {
    return CURATED_OVERRIDES.has(projectId);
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
 * Resolve all media for a project, preferring the verified S3 manifest and
 * falling back to hand-curated seed media before any generic neighbourhood
 * photo — so a project never fronts itself with a picture of another building.
 * Optional media resolves to '' (or [] for the gallery) so pages can simply
 * hide the corresponding block.
 */
export function resolveProjectMedia(
    projectId: string,
    areaId: string,
    curated: CuratedProjectMedia = {},
): ResolvedProjectMedia {
    // An override rejects every bucket-sourced image for this project, the
    // per-project tile in the area folder included — it is cut from the same
    // misleading source.
    const overridden = CURATED_OVERRIDES.has(projectId);
    const media = overridden ? undefined : desarrolloMedia[projectId];
    const area = areaMedia[areaId];

    const s3Gallery = (media?.gallery ?? []).map((file) => desarrolloGalleryUrl(projectId, file));
    const gallery = s3Gallery.length ? s3Gallery : (curated.gallery ?? []);
    const banner = media?.banner ? desarrolloUrl(projectId, media.banner) : '';

    // The area folder also holds a per-project tile; it still pictures *this*
    // project, so it outranks the neighbourhood banner as a last resort.
    const tile = overridden ? undefined : area?.projectThumbs?.[projectId];
    const areaThumb = tile ? areaUrl(areaId, tile) : '';
    const ownThumb = media?.thumbnail ? desarrolloUrl(projectId, media.thumbnail) : '';

    const image = banner || s3Gallery[0] || curated.image || areaThumb || areaFallbackImage(areaId);
    const thumbnail = ownThumb || curated.thumbnail || areaThumb || image;

    return {
        image,
        thumbnail,
        gallery,
        factsheetPdf: media?.factsheetPdf ? desarrolloPdfUrl(projectId, media.factsheetPdf) : (curated.factsheetPdf ?? ''),
        floorplansPdf: media?.floorplansPdf ? desarrolloPdfUrl(projectId, media.floorplansPdf) : (curated.floorplansPdf ?? ''),
        videoUrl: media?.video ? desarrolloUrl(projectId, media.video) : (curated.videoUrl ?? ''),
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
