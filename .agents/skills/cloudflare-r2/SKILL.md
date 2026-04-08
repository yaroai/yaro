---
name: cloudflare-r2
description: >-
  Implement Cloudflare R2 object storage flows with Workers bindings,
  S3-compatible SDKs, presigned URLs, multipart upload, and CLI tools. Use this
  skill whenever the user mentions Cloudflare R2, Cloudflare object storage,
  S3-compatible buckets on Cloudflare, upload/download/delete flows, presigned
  URLs, or migrating S3 code to R2. Also use it when you need to confirm whether
  an S3 operation, header, or feature is unsupported in R2 before writing code.
---

# Cloudflare R2

Implement and maintain R2-backed storage flows. Reuse existing repository helpers before inventing new abstractions, and keep credentials server-side unless the user explicitly needs presigned client uploads.

## Quick facts

- Endpoint: `https://<ACCOUNT_ID>.r2.cloudflarestorage.com`
- Region: `auto`
- Compatibility aliases: empty region and `us-east-1` both map to `auto`
- Prefer `ListObjectsV2` over `ListObjects`
- If the user asks for the latest support status of an S3 operation or header, verify against the official Cloudflare docs before answering because R2 compatibility changes over time

## Routing

Choose the access pattern first, then read only the matching reference:

| Need | Reference | Use for |
| --- | --- | --- |
| Pick an upload, delete, or presign flow | `references/decision-guide.md` | Workers API, S3 SDKs, multipart uploads, CLI usage, size limits |
| Check whether an S3 feature is supported | `references/s3-compatibility.md` | Supported operations, unsupported headers, R2-specific caveats |
| Reuse the local implementation on this machine | `references/sports-pics.md` | Concrete TypeScript and Python R2 patterns from `sports-pics` |

## Workflow

1. Identify the runtime and caller.
   - Worker server code: prefer the Workers binding API.
   - Node/Bun/Python backend: prefer the S3-compatible SDK path.
   - Browser or mobile direct upload: generate presigned URLs on the server.
   - Local or bulk transfer: prefer `rclone`; use Wrangler for one-off object operations only.
2. Identify the object size and reliability needs.
   - Small or medium single-request uploads: single `PUT`.
   - Large, resumable, or parallel uploads: multipart.
3. Check compatibility before coding.
   - If the request mentions ACLs, bucket owner headers, request payer, tagging, object lock, KMS SSE, bucket policies, notifications, replication, or website redirects, read `references/s3-compatibility.md` first.
4. Reuse local patterns when available.
   - On this machine, `sports-pics` already has a strong R2 integration. Read `references/sports-pics.md` before creating new helpers for similar flows.

## Implementation rules

- Centralize R2 client construction and environment validation in one module.
- Set `ContentType` explicitly on uploads.
- Set `CacheControl` intentionally instead of relying on defaults.
- Store bucket and key separately from any derived public URL.
- Do not expose R2 access keys in browser code. Use presigned URLs for direct client uploads.
- Abort multipart uploads on failure when managing parts manually.
- If an S3 feature is not supported by R2, say so plainly and propose the closest supported alternative.

## Local reuse notes

When working against patterns similar to `sports-pics`, start by reading these local files:

- `/Users/josiah/Dev/sports-pics/src/lib/r2.ts`
- `/Users/josiah/Dev/sports-pics/src/lib/image-storage.ts`
- `/Users/josiah/Dev/sports-pics/src/lib/image-preview.ts`
- `/Users/josiah/Dev/sports-pics/src/routes/api/uploads/images.ts`
- `/Users/josiah/Dev/sports-pics/modal_app/storage.py`
- `/Users/josiah/Dev/sports-pics/src/scripts/backfill-image-previews.ts`

Those files cover env-driven S3 client setup, upload/download/stream/copy/delete helpers, derived preview generation, and Python `boto3` access to the same bucket.
