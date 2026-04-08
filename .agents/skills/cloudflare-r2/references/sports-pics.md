# Local Reference: sports-pics

Use this reference when the user wants R2 code similar to the existing implementation on this machine. The active repo is:

- `/Users/josiah/Dev/sports-pics`

## Core TypeScript helper

Primary file:

- `/Users/josiah/Dev/sports-pics/src/lib/r2.ts`

What it does:

- Builds a cached `S3Client` with:
  - `region: "auto"`
  - `endpoint: https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`
- Validates required env vars:
  - `R2_ACCOUNT_ID`
  - `R2_ACCESS_KEY_ID`
  - `R2_SECRET_ACCESS_KEY`
  - `R2_BUCKET_NAME`
- Supports optional env vars:
  - `R2_PUBLIC_URL_BASE`
  - `R2_IMAGE_PREFIX`
  - `R2_UPLOAD_MAX_BYTES`
- Exposes reusable helpers:
  - `uploadImageToR2`
  - `uploadBufferToR2`
  - `downloadObjectFromR2`
  - `getObjectStreamFromR2`
  - `copyObjectWithinR2`
  - `deleteObjectFromR2`
  - `resolvePublicUrlForKey`

Implementation choices worth copying:

- Validate file size and MIME type before upload.
- Build object keys from a configurable prefix plus a sanitized stem.
- Store `bucket` and `key` as first-class metadata.
- Treat the public URL as derived and optional.
- Set explicit `ContentType`, `ContentLength`, and `CacheControl`.
- Use long-lived immutable caching for uploaded image objects when appropriate.

## Upload API pattern

Relevant files:

- `/Users/josiah/Dev/sports-pics/src/lib/image-storage.ts`
- `/Users/josiah/Dev/sports-pics/src/routes/api/uploads/images.ts`

Current pattern:

- The route accepts `multipart/form-data`.
- It validates that the form field is a `File`.
- It uploads the original image to R2.
- It immediately creates and uploads a derived preview object.
- It returns structured metadata including preview bucket/key info.

This is a good pattern when the app needs server-side validation plus derived assets, not raw presigned uploads.

## Streaming and download pattern

Relevant file:

- `/Users/josiah/Dev/sports-pics/src/routes/api/images/$imageId.ts`

Pattern:

- Look up `bucket` and `objectKey` from the database.
- Stream the object from R2 instead of buffering the whole response.
- Forward `Content-Type`, optional `Content-Length`, `ETag`, and `Last-Modified`.
- Override cache policy at the application response boundary when needed.

Use this when authenticated downloads or app-controlled response headers matter.

## Derived preview workflow

Relevant file:

- `/Users/josiah/Dev/sports-pics/src/lib/image-preview.ts`

Pattern:

- Download or receive the source image buffer.
- Transform it with `sharp`.
- Upload a JPEG preview back to R2.
- Track preview bucket/key separately from the original.

This is the reference path for server-side derivative generation on top of R2.

## Copy/delete migration workflow

Relevant file:

- `/Users/josiah/Dev/sports-pics/src/scripts/backfill-image-previews.ts`

Pattern:

- Rebuild missing or outdated preview objects.
- Optionally move originals by:
  - copying within R2 to a protected key
  - deleting the old object
  - updating the database record

Use this when you need an internal migration script that reorganizes keys without re-uploading from a client.

## Python worker pattern

Relevant file:

- `/Users/josiah/Dev/sports-pics/modal_app/storage.py`

Pattern:

- Use `boto3.client("s3", endpoint_url=..., region_name="auto")`
- Reuse the same R2 credentials as the TypeScript app
- Implement simple `download_bytes`, `upload_bytes`, and `upload_pil_image` helpers
- Build public URLs from `R2_PUBLIC_URL_BASE` only when needed

This is the local reference if the user wants the same R2 bucket accessed from Python jobs or worker infrastructure.

## Environment documentation

Relevant file:

- `/Users/josiah/Dev/sports-pics/README.md`

The README documents:

- required R2 env vars
- optional `R2_PUBLIC_URL_BASE`, `R2_IMAGE_PREFIX`, and `R2_UPLOAD_MAX_BYTES`
- the server-side upload route
- how the app and Modal worker both use the same R2-backed object store

## Reuse guidance

When implementing R2 in another repo, use `sports-pics` as the template if the app needs:

- a centralized S3 client wrapper
- server-side upload validation
- streaming downloads
- derived asset generation
- copy/delete helpers for internal migrations
- shared TypeScript and Python access to the same R2 bucket
