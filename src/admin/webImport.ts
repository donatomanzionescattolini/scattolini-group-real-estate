export interface ExtractedPageData {
    entityType: 'project' | 'area' | 'agent';
    title: string;
    description: string;
    sourceUrl: string;
    project: {
        name: string;
        description: string;
        image: string;
        gallery: string[];
        factsheetPdf: string;
        floorplansPdf: string;
        videoUrl: string;
        areaName: string;
    };
    area: {
        name: string;
        description: string;
        image: string;
        bannerImage: string;
        gallery: string[];
    };
    agent: {
        firstName: string;
        lastName: string;
        role: string;
        photo: string;
        email: string;
        phone: string;
    };
    links: string[];
    images: string[];
    reasons: string[];
}

export async function extractPageData(url: string): Promise<{ ok: true; data: ExtractedPageData } | {
    ok: false;
    error: string
}> {
    try {
        const encoded = encodeURIComponent(url.trim());
        const response = await fetch(`/api/extract-page?url=${encoded}`);
        const payload = await response.json().catch(() => null);
        if (!payload || typeof payload !== 'object') {
            return {
                ok: false,
                error: 'Extractor endpoint did not return JSON. In local Vite dev, run a server that supports /api routes (e.g. vercel dev).',
            };
        }
        if (!response.ok || !payload?.ok) {
            if (response.status === 404) {
                return {
                    ok: false,
                    error: 'Extractor API not available in this runtime (/api/extract-page returned 404).'
                };
            }
            return {ok: false, error: payload?.error || `Extraction failed (${response.status}).`};
        }
        return {ok: true, data: payload.data as ExtractedPageData};
    } catch (error) {
        return {ok: false, error: error instanceof Error ? error.message : 'Unknown extraction error.'};
    }
}
