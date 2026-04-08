# Cloudflare R2 S3 Compatibility

Use this reference when the user wants S3-style code and you need to confirm whether R2 supports an operation, header, or behavior.

## Global rules

- S3 endpoint: `https://<ACCOUNT_ID>.r2.cloudflarestorage.com`
- Region: `auto`
- `LocationConstraint` for bucket creation also uses `auto`
- Empty region and `us-east-1` both alias to `auto`
- Prefer `ListObjectsV2` over `ListObjects`

If the user asks for the latest support status of a specific operation, verify the official Cloudflare docs before answering because this matrix can change.

## Broadly supported operations

### Bucket-level

Supported bucket operations from the provided docs:

- `ListBuckets`
- `HeadBucket`
- `CreateBucket`
- `DeleteBucket`
- `DeleteBucketCors`
- `GetBucketCors`
- `PutBucketCors`
- `GetBucketLifecycleConfiguration`
- `PutBucketLifecycleConfiguration`
- `GetBucketLocation`
- `GetBucketEncryption`

### Object-level

Supported object operations from the provided docs:

- `HeadObject`
- `ListObjects`
- `ListObjectsV2`
- `GetObject`
- `PutObject`
- `DeleteObject`
- `DeleteObjects`
- `CopyObject`
- `ListMultipartUploads`
- `CreateMultipartUpload`
- `UploadPart`
- `UploadPartCopy`
- `ListParts`
- `CompleteMultipartUpload`
- `AbortMultipartUpload`

## Common unsupported features

These are the big ones to check before writing code:

- ACL headers such as `x-amz-acl` and grant headers
- `x-amz-expected-bucket-owner`
- `x-amz-request-payer`
- Object tagging APIs and tagging headers
- Object lock headers and object lock configuration APIs
- SSE-KMS style headers:
  - `x-amz-server-side-encryption`
  - `x-amz-server-side-encryption-aws-kms-key-id`
  - `x-amz-server-side-encryption-context`
  - `x-amz-server-side-encryption-bucket-key-enabled`
- Website redirect metadata: `x-amz-website-redirect-location`
- Multi-factor delete headers like `x-amz-mfa`
- Many bucket administration APIs such as bucket policy, replication, versioning, tagging, notifications, website hosting, public access block, ACLs, and accelerate configuration

When one of these appears in an AWS example, remove it and rewrite the solution around supported R2 behavior.

## Features that are supported on important object calls

### Conditional and range reads

Supported on `HeadObject` and `GetObject`:

- `If-Match`
- `If-Modified-Since`
- `If-None-Match`
- `If-Unmodified-Since`
- `Range`
- `partNumber` or `PartNumber`

### SSE-C

R2 supports SSE-C headers on several object operations, including:

- `HeadObject`
- `GetObject`
- `PutObject`
- `CreateMultipartUpload`
- `CopyObject`
- `UploadPart`
- `UploadPartCopy`

Do not confuse SSE-C support with SSE-KMS support. The KMS-style headers remain unsupported in the provided docs.

### Metadata and storage class

Supported on `PutObject` and `CreateMultipartUpload`:

- `Content-Type`
- `Cache-Control`
- `Content-Disposition`
- `Content-Encoding`
- `Content-Language`
- `Expires`
- `Content-MD5`
- `x-amz-storage-class`
- `STANDARD`
- `STANDARD_IA`

## Explicitly unimplemented object tagging APIs

The provided docs mark these as unimplemented:

- `GetObjectTagging`
- `PutObjectTagging`
- `DeleteObjectTagging`

If the user asks for object tags in R2, call out that the S3 tagging APIs are unavailable in the compatibility notes you were given.

## Bucket APIs that are still unimplemented in the provided docs

The supplied compatibility page marks these families as unimplemented:

- Bucket ACLs
- Bucket analytics
- Intelligent tiering configuration
- Inventory configuration
- Legacy `GetBucketLifecycle` and `PutBucketLifecycle`
- Bucket logging
- Metrics configuration
- Bucket notifications
- Ownership controls
- Bucket policy and policy status
- Replication
- Request payment
- Bucket tagging
- Bucket versioning
- Bucket website hosting
- Object lock configuration
- Public access block
- Bucket accelerate configuration
- `PutBucketEncryption`

## Checksum notes

From the provided docs:

- `CRC64NVME` supports `FULL_OBJECT` but not `COMPOSITE`
- `CRC32`, `CRC32C`, `SHA1`, and `SHA256` support `COMPOSITE` but not `FULL_OBJECT`

Several AWS checksum headers are still marked unsupported on many bucket APIs, so do not assume generic checksum middleware is always accepted.
