/**
 * s3-inventory.mjs
 * Lists every object in the source S3 bucket and writes a manifest to
 * scripts/s3-manifest.json. Credentials come from env vars:
 *   AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_REGION (default us-east-1)
 *   S3_BUCKET (default pagina-mama)
 */
import {ListObjectsV2Command, S3Client} from "@aws-sdk/client-s3";
import {writeFileSync} from "fs";
import {dirname, resolve} from "path";
import {fileURLToPath} from "url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const BUCKET = process.env.S3_BUCKET || "pagina-mama";
const REGION = process.env.AWS_REGION || "us-east-1";

const s3 = new S3Client({
    region: REGION,
    credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    },
});

async function main() {
    console.log(`Listing s3://${BUCKET} (region ${REGION})…\n`);
    const objects = [];
    let token;
    do {
        const res = await s3.send(
            new ListObjectsV2Command({Bucket: BUCKET, ContinuationToken: token})
        );
        for (const o of res.Contents || []) {
            objects.push({Key: o.Key, Size: o.Size, LastModified: o.LastModified});
        }
        token = res.IsTruncated ? res.NextContinuationToken : undefined;
    } while (token);

    objects.sort((a, b) => a.Key.localeCompare(b.Key));

    const totalBytes = objects.reduce((s, o) => s + (o.Size || 0), 0);
    const byTopLevel = {};
    for (const o of objects) {
        const top = o.Key.split("/").slice(0, 2).join("/");
        byTopLevel[top] = (byTopLevel[top] || 0) + 1;
    }

    writeFileSync(
        resolve(root, "scripts/s3-manifest.json"),
        JSON.stringify(objects, null, 2)
    );

    const summary = [
        `Bucket: ${BUCKET} (region ${REGION})`,
        `Total objects: ${objects.length}`,
        `Total size:    ${(totalBytes / 1024 / 1024).toFixed(1)} MB`,
        ``,
        `Top prefixes (object count):`,
        ...Object.entries(byTopLevel)
            .sort((a, b) => b[1] - a[1])
            .map(([k, v]) => `  ${String(v).padStart(5)}  ${k}`),
    ].join("\n");
    writeFileSync(resolve(root, "scripts/s3-inventory-summary.txt"), summary);

    console.log(`Total objects: ${objects.length}`);
    console.log(`Total size:    ${(totalBytes / 1024 / 1024).toFixed(1)} MB\n`);
    console.log("Top prefixes (object count):");
    for (const [k, v] of Object.entries(byTopLevel).sort((a, b) => b[1] - a[1]).slice(0, 40)) {
        console.log(`  ${String(v).padStart(5)}  ${k}`);
    }
    console.log(`\nManifest written to scripts/s3-manifest.json`);
}

main().catch((e) => {
    console.error("ERROR:", e.name, "-", e.message);
    try {
        writeFileSync(
            resolve(root, "scripts/s3-inventory-summary.txt"),
            `ERROR: ${e.name} - ${e.message}`
        );
    } catch {
    }
    process.exit(1);
});

