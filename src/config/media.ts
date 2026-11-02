/** Public bucket root, without /assets2. Defaults to the existing S3 host. */
export const LEGACY_MEDIA_BASE = 'https://pagina-mama.s3.amazonaws.com';
export const MEDIA_BASE_URL = (import.meta.env.VITE_MEDIA_BASE_URL || LEGACY_MEDIA_BASE).replace(/\/+$/, '');

/** Remap only this site's S3 URLs; leave external and local assets intact. */
export function mediaUrl(url: string): string {
    return url.startsWith(`${LEGACY_MEDIA_BASE}/`)
        ? `${MEDIA_BASE_URL}${url.slice(LEGACY_MEDIA_BASE.length)}`
        : url;
}

/** Apply the host override to content loaded from Firestore or local storage. */
export function remapMediaContent<T>(value: T): T {
    if (typeof value === 'string') return mediaUrl(value) as T;
    if (Array.isArray(value)) return value.map(remapMediaContent) as T;
    if (value && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype) {
        return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, remapMediaContent(item)])) as T;
    }
    return value;
}
