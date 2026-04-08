# Cloudflare R2 Decision Guide

Use this reference after the skill triggers and you need to choose the right R2 pattern.

## Choose the access pattern

| Situation | Best fit | Why |
| --- | --- | --- |
| Worker code uploads server-side | Workers binding `env.MY_BUCKET.put()` | Shortest path inside Cloudflare Workers |
| Backend service already uses AWS SDK or `boto3` | S3-compatible SDK | Minimal migration from S3-style code |
| Browser or mobile app must upload directly | Presigned `PUT` URL | Keeps credentials off the client |
| Large file, resumable upload, or parallelism | Multipart upload | Retry parts instead of restarting the whole upload |
| Local or bulk sync | `rclone` | Better for folders and migration jobs |
| One-off object upload/delete from a dev machine | Wrangler | Fine for small admin actions, not bulk work |

## Upload methods

### Single upload

Use for small to medium files, roughly under `~100 MB`, when simplicity matters more than resumability.

- Maximum object size: `5 GiB`
- One request only
- If the upload fails, restart the whole thing

Typical patterns:

- Workers: `await env.MY_BUCKET.put(key, body, { httpMetadata: { contentType } })`
- TypeScript/JavaScript S3 SDK: `new PutObjectCommand({ Bucket, Key, Body, ContentType })`
- Python `boto3`: `s3.put_object(Bucket=..., Key=..., Body=..., ContentType=...)`

### Multipart upload

Use for large files, parallel uploads, or resumability.

- Maximum object size: `5 TiB`
- Maximum parts: `10,000`
- Part size: `5 MiB` to `5 GiB`
- All parts except the last must be at least `5 MiB`
- All parts except the last should be the same size

Workers API path:

- Start: `createMultipartUpload(key)`
- Continue: `resumeMultipartUpload(key, uploadId)`
- Upload parts: `uploadPart(partNumber, body)`
- Finish: `complete(parts)`
- Failure cleanup: `abort()`

S3 SDK path:

- High-level automatic multipart: `@aws-sdk/lib-storage` `Upload`
- Low-level manual multipart:
  - `CreateMultipartUploadCommand`
  - `UploadPartCommand`
  - `CompleteMultipartUploadCommand`
  - `AbortMultipartUploadCommand`

Operational notes:

- Abort incomplete multipart uploads on failure.
- R2 aborts incomplete multipart uploads after `7` days by default unless a lifecycle policy changes that.
- Multipart ETags differ from single `PUT` ETags.

## Presigned uploads

Use when the client uploads directly and your server should only mint temporary permissions.

Server-side signing patterns:

- Workers: `aws4fetch` with `signQuery: true`
- TypeScript/JavaScript: `getSignedUrl(S3, new PutObjectCommand(...), { expiresIn: 3600 })`
- Python: `generate_presigned_url("put_object", Params=..., ExpiresIn=3600)`

Rules:

- Keep `R2_ACCESS_KEY_ID` and `R2_SECRET_ACCESS_KEY` on the server only.
- Return the signed URL to the client; do not proxy the whole object through the app unless you need validation or transformation.

## Delete patterns

- Workers: `await env.MY_BUCKET.delete(key)`
- S3 SDK: `new DeleteObjectCommand({ Bucket, Key })`
- Wrangler: `wrangler r2 object delete bucket/key`

CLI delete is irreversible. Call that out before suggesting bulk deletes.

## CLI notes

### `rclone`

Good for bulk uploads, directory sync, and copying from other storage providers.

Examples:

```bash
rclone copy /path/to/local/image.png r2:bucket_name
rclone copy /path/to/local/folder r2:bucket_name
rclone ls r2:bucket_name
```

### Wrangler

Good for one object at a time.

- Upload limit: about `315 MB`
- Better for small manual admin tasks than for migration or bulk upload work

Examples:

```bash
wrangler r2 object put test-bucket/image.png --file=image.png
wrangler r2 object delete test-bucket/image.png
```

## Baseline connection settings

For S3-compatible SDKs, the canonical R2 client shape is:

- `region: "auto"`
- `endpoint: https://<ACCOUNT_ID>.r2.cloudflarestorage.com`
- credentials from R2 API tokens or access keys

If the user is migrating S3 code, preserve the bucket/key flow and swap in the R2 endpoint plus region `auto`.
