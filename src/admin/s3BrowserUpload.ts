import {PutObjectCommand, S3Client} from '@aws-sdk/client-s3';

const REGION = (import.meta.env.VITE_AWS_REGION as string | undefined) ?? 'us-east-1';
const BUCKET = (import.meta.env.VITE_S3_BUCKET as string | undefined) ?? 'pagina-mama';
const ACCESS_KEY = (import.meta.env.VITE_AWS_ACCESS_KEY_ID as string | undefined) ?? '';
const SECRET_KEY = (import.meta.env.VITE_AWS_SECRET_ACCESS_KEY as string | undefined) ?? '';
const SESSION_TOKEN = (import.meta.env.VITE_AWS_SESSION_TOKEN as string | undefined) ?? undefined;

export interface UploadResult {
    ok: boolean;
    url?: string;
    error?: string;
}

function getClient(): S3Client {
    return new S3Client({
        region: REGION,
        credentials: {
            accessKeyId: ACCESS_KEY,
            secretAccessKey: SECRET_KEY,
            ...(SESSION_TOKEN ? {sessionToken: SESSION_TOKEN} : {}),
        },
    });
}

export function validateS3Config(): string[] {
    const problems: string[] = [];
    if (!ACCESS_KEY) problems.push('Missing VITE_AWS_ACCESS_KEY_ID.');
    if (!SECRET_KEY) problems.push('Missing VITE_AWS_SECRET_ACCESS_KEY.');
    if (!REGION) problems.push('Missing VITE_AWS_REGION.');
    if (!BUCKET) problems.push('Missing VITE_S3_BUCKET.');
    return problems;
}

function buildPublicUrl(key: string): string {
    return `https://${BUCKET}.s3.amazonaws.com/${key}`;
}

export function fileExtension(name: string): string {
    const dotIndex = name.lastIndexOf('.');
    return dotIndex > -1 ? name.slice(dotIndex + 1).toLowerCase() : 'bin';
}

export async function uploadBrowserFileToS3(key: string, file: File): Promise<UploadResult> {
    const configProblems = validateS3Config();
    if (configProblems.length > 0) {
        return {ok: false, error: configProblems.join(' ')};
    }

    try {
        const client = getClient();
        await client.send(new PutObjectCommand({
            Bucket: BUCKET,
            Key: key,
            Body: new Uint8Array(await file.arrayBuffer()),
            ContentType: file.type || 'application/octet-stream',
        }));
        return {ok: true, url: buildPublicUrl(key)};
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown S3 upload error.';
        return {ok: false, error: message};
    }
}

