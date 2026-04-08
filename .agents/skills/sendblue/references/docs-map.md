# Sendblue Docs Map

Use this file when you need the current Sendblue docs quickly and do not want to guess where a feature is documented.

## Best Entry Points

- Agent-friendly overview: `https://docs.sendblue.com/llms.txt`
- Navigation tree and human docs home: `https://docs.sendblue.com/`
- Full endpoint reference: `https://docs.sendblue.com/api`
- API v2 guide set: `https://docs.sendblue.com/api-v2`

## How The Docs Are Organized

The current docs are split into a few stable sections:

- `Getting Started`
  - Core setup and the first messaging flow.
  - Pages: Quickstart, Introduction, Credentials, Client packages, Sending messages, Receiving messages, Group messages, Webhooks.
- `Guides`
  - Focused feature guides like typing indicators, expressive messages, voice notes, contact cards, and iMessage support checks.
- `API v2`
  - Topic-based reference pages for newer feature areas like messages, contacts, media, reactions, read receipts, typing indicators, RCS, contact sharing, and line provisioning.
- `Calling`
  - Twilio and FaceTime coverage.
- `Platform`
  - Security, limits, queues, and FAQ.
- `API Reference`
  - OpenAPI-style endpoint reference with schemas and request examples.

## Recommended Reading Order

### If the task is "send or receive a message"

1. `https://docs.sendblue.com/getting-started/credentials`
2. `https://docs.sendblue.com/getting-started/sending-messages`
3. `https://docs.sendblue.com/getting-started/receiving-messages`
4. `https://docs.sendblue.com/getting-started/webhooks`
5. `https://docs.sendblue.com/api`

### If the task is "add or fix webhooks"

1. `https://docs.sendblue.com/getting-started/webhooks`
2. `https://docs.sendblue.com/getting-started/receiving-messages`
3. `https://docs.sendblue.com/getting-started/sending-messages`
4. `https://docs.sendblue.com/security`
5. `https://docs.sendblue.com/api`

### If the task is "add a new Sendblue capability"

1. `https://docs.sendblue.com/llms.txt`
2. Relevant feature page under `https://docs.sendblue.com/api-v2`
3. Relevant focused guide under `https://docs.sendblue.com/guides/...` if it exists
4. `https://docs.sendblue.com/api`
5. `https://docs.sendblue.com/limits`

## High-Value Pages For StrongHer

- Credentials: `https://docs.sendblue.com/getting-started/credentials`
- Sending messages: `https://docs.sendblue.com/getting-started/sending-messages`
- Receiving messages: `https://docs.sendblue.com/getting-started/receiving-messages`
- Webhooks: `https://docs.sendblue.com/getting-started/webhooks`
- API v2 overview: `https://docs.sendblue.com/api-v2`
- Limits and queues: `https://docs.sendblue.com/limits`
- Security and compliance: `https://docs.sendblue.com/security`

## Important Doc Facts To Preserve

- Current docs say Sendblue requests must come from a backend server.
- Current docs describe authentication with `sb-api-key-id` and `sb-api-secret-key`.
- Current docs require `from_number` for message sends.
- Current docs document `status_callback` for outbound status updates.
- Current docs document `receive` and `outbound` webhook payloads with `message_handle`, status, number fields, optional error fields, and service metadata.
- Current docs describe rate limits and queueing, so bulk-send work should check limits before implementation.

## Known Integration Note

The Sendblue docs currently emphasize `https://api.sendblue.com`, while this repository's helper currently targets `https://api.sendblue.co/api`. Treat that as a deliberate verification point, not an automatic cleanup. Confirm real upstream behavior before changing the hostname in production code.
