import {auth} from '../config/firebase';

export interface UploadResult {
    ok: boolean;
    url?: string;
    error?: string;
}

export function fileExtension(name: string): string {
    const dotIndex = name.lastIndexOf('.');
    return dotIndex > -1 ? name.slice(dotIndex + 1).toLowerCase() : 'bin';
}

/** Request a short-lived upload URL; storage credentials stay on the server. */
export async function uploadBrowserFileToS3(key: string, file: File): Promise<UploadResult> {
    if (!auth?.currentUser) return {ok: false, error: 'Sign in before uploading media.'};
    try {
        const token = await auth.currentUser.getIdToken();
        const response = await fetch('/api/s3?action=presign', {
            method: 'POST',
            headers: {'Content-Type': 'application/json', Authorization: `Bearer ${token}`},
            body: JSON.stringify({key, contentType: file.type || 'application/octet-stream'}),
        });
        if (!response.ok) throw new Error('Could not authorize the media upload.');
        const {url, publicUrl} = await response.json();
        if (!url || !publicUrl) throw new Error('Invalid upload response.');
        const upload = await fetch(url, {
            method: 'PUT',
            headers: {'Content-Type': file.type || 'application/octet-stream'},
            body: file,
        });
        if (!upload.ok) throw new Error(`Media upload failed (${upload.status}).`);
        return {ok: true, url: publicUrl};
    } catch (error) {
        return {ok: false, error: error instanceof Error ? error.message : 'Media upload failed.'};
    }
}
