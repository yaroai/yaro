---
name: sendblue
description: "Sendblue integration guide for StrongHer Purpose. Use this whenever a task mentions Sendblue, Send Blue, iMessage, SMS, MMS, RCS, Sendblue webhooks, outbound phone-number messaging, inbound texting flows, `SENDBLUE_*` env vars, or `message_handle` correlation. Covers Sendblue docs lookup, implementation best practices, and exactly how this repository currently uses Sendblue."
---

# Sendblue Guide

Work on Sendblue code in this repository without guessing. Check the current Sendblue docs first, then map the requested change onto the existing StrongHer integration.

## Start Here

1. Read [references/docs-map.md](references/docs-map.md) for the official docs layout and the right page for the task.
2. Read [references/strongher-purpose.md](references/strongher-purpose.md) for the current app integration.
3. Search the repo with `rg -n -i "sendblue|send blue"` before editing so you catch any newly added call sites.

## Official Docs Workflow

- Start with `https://docs.sendblue.com/llms.txt`. It is the fastest current overview of Sendblue features, top-level sections, and important constraints.
- Use the docs homepage, `https://docs.sendblue.com/`, when you need the navigation tree or want to confirm where a feature lives.
- For auth and core messaging flows, read these pages first:
  - `https://docs.sendblue.com/getting-started/credentials`
  - `https://docs.sendblue.com/getting-started/sending-messages`
  - `https://docs.sendblue.com/getting-started/receiving-messages`
  - `https://docs.sendblue.com/getting-started/webhooks`
- For new capabilities, jump to the relevant API v2 page or the full API reference:
  - `https://docs.sendblue.com/api-v2`
  - `https://docs.sendblue.com/api`
- For operational constraints, confirm:
  - `https://docs.sendblue.com/limits`
  - `https://docs.sendblue.com/security`

## Sendblue Best Practices

- Keep Sendblue traffic server-side. Current Sendblue docs explicitly say frontend/browser requests are blocked.
- Use E.164 phone numbers everywhere.
- Always provide `from_number` from trusted server config.
- Persist `message_handle` so inbound dedupe and outbound status reconciliation stay reliable.
- Treat webhooks as at-least-once delivery. Make handlers idempotent and return `2xx` once the event is safely handled.
- Verify webhook secrets before doing any non-trivial work.
- Use `status_callback` or outbound webhooks to reconcile status changes. Do not treat the initial send response as the final delivery state.
- Respect plan-specific behavior. Shared/free lines require contact verification before outbound messaging; dedicated lines do not.
- Respect Sendblue rate limits and queue behavior before building loops, campaigns, or retries.
- When adding a new Sendblue capability, extend the shared Zod schemas and persistence model instead of passing untyped payloads through the system.
- If Sendblue docs and existing code disagree, verify upstream behavior before making a production change. Do not "clean up" integration details based on memory.

## StrongHer Workflow

- Most Sendblue changes touch some combination of:
  - `services/mastra/src/sendblue.ts`
  - `services/mastra/src/index.ts`
  - `services/mastra/src/conversation.ts`
  - `services/mastra/src/agent.ts`
  - `packages/shared/src/contracts/index.ts`
  - `packages/shared/src/db/schema.ts`
- Update both receive and outbound schemas when Sendblue webhook payloads change.
- If persistence changes, update both the schema and the code that saves or reconciles Sendblue events.
- If you change DB schema files, run `bun run db:generate` and `bun run db:migrate`.
- Add boundary logging for sends, webhooks, validation failures, and status updates using the project’s required `[functionName | file.ts]` prefix.
- Run `bun run check` after edits. After major Sendblue changes, run tests as well.
- Do not run the dev server unless the user explicitly asks.

## Current Coverage In This App

- Outbound sending is implemented with a small `fetch` helper, not the official SDK.
- Inbound receive webhooks and outbound status webhooks are both wired.
- The agent, campaign runner, manual admin reply path, and agent fallback path can all send messages through Sendblue.
- The app stores Sendblue handles, statuses, service names, error info, and raw payloads for later correlation.
- The app does not currently use Sendblue contacts CRUD, media upload, typing indicators, reactions, read receipts, carousel, line provisioning, or MCP features.

## Extension Rules

- When adding a feature like media, typing indicators, reactions, or contacts, read the feature page and the API reference before writing code.
- Prefer small wrapper helpers in `services/mastra/src/sendblue.ts` rather than sprinkling raw Sendblue `fetch` calls around the codebase.
- Keep secret handling and webhook validation centralized.
- Add or update tests near `services/mastra/src/sendblue.test.ts` when you change request building or header validation behavior.

## References

- [references/docs-map.md](references/docs-map.md)
