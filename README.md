# Yaro

Yaro is a personal relationship workspace. It gives you one place to chat with an AI assistant about your day, sync email from Gmail, receive iMessage / SMS from Sendblue, and keep a single view of the contacts behind those conversations.

The app is a TanStack Start project that runs a Vite-powered React UI on top of a Nitro API server, backed by a Neon Postgres database, Better Auth for sign-in, and a separate Mastra agent service for richer AI workflows.

## Feature overview

- **Authenticated workspace** at `/home` with sidebar tabs for Home (AI chat), Contacts, Emails, and Messages, plus a Profile page.
- **AI chat** at `/home` powered by OpenAI through `POST /api/chat`, with a one-click "Generate today's priorities" prompt.
- **Gmail integration** via Better Auth's Google OAuth and a dedicated Gmail connector — connect, sync, and optionally receive Gmail push notifications through `POST /api/webhooks/gmail`.
- **Sendblue inbound messaging** through `POST /api/webhooks/sendblue` for iMessage / SMS / MMS / RCS.
- **Contacts store** with server-side CRUD (`/api/contacts`) plus a seed script for demo data.
- **Onboarding flow** that runs on first login to capture attribution, prompt for Gmail connection, and kick off the first sync.
- **Mastra agent service** (`apps/mastra`) exposing `yaro-agent` over Mastra Studio on `http://localhost:4111`.

## Tech stack

| Area | Choice |
| --- | --- |
| Framework | [TanStack Start](https://tanstack.com/start) + [TanStack Router](https://tanstack.com/router) (file-based routes in `src/routes`) |
| Data | [TanStack Query](https://tanstack.com/query) + [TanStack DB](https://tanstack.com/db) |
| UI | React 19, [Tailwind CSS v4](https://tailwindcss.com/), [shadcn/ui](https://ui.shadcn.com/), `lucide-react` |
| Server | [Nitro](https://nitro.build/) API routes under `server/routes/api/*` |
| Auth | [Better Auth](https://www.better-auth.com) with Google OAuth + Gmail connector |
| Database | [Neon](https://neon.tech) Postgres (auto-provisioned in dev via `vite-plugin-neon-new`) |
| Agents | [Mastra](https://mastra.ai) (`apps/mastra`) running the `yaro-agent` |
| Messaging | [Sendblue](https://sendblue.co) inbound webhook |
| Env schema | [`@t3-oss/env-core`](https://env.t3.gg/) + [Zod](https://zod.dev) |
| Tooling | [Biome](https://biomejs.dev/), [Vitest](https://vitest.dev/), [Bun](https://bun.com/) |
| Observability | [Sentry](https://sentry.io) (configured in `src/router.tsx`) |

## Repository layout

```
.
├── apps/mastra/              # Standalone Mastra agent server (yaro-agent)
├── scripts/                  # Dev launcher, Better Auth migrate, seed scripts
├── server/routes/api/        # Nitro API routes (auth, chat, contacts, gmail, webhooks)
├── src/
│   ├── components/           # UI components (Header, OnboardingModal, ...)
│   ├── integrations/         # Better Auth client wiring
│   ├── lib/                  # Shared client/server helpers (auth, gmail, contacts, messages, ...)
│   ├── server/               # Server-only helpers (contacts-store, messages-store, logger, gmail)
│   ├── routes/               # TanStack Router routes (`/`, `/sign-in`, `/home/*`, `/privacy`, `/terms`)
│   └── styles.css            # Tailwind entry
├── vite.config.ts            # Vite + TanStack Start + React Compiler + neon-new plugin
└── package.json              # Scripts + dependencies (Bun workspace)
```

## Getting started

### 1. Prerequisites

- [Bun](https://bun.com/) (the project uses `bun` as its primary runtime and package manager)
- A Neon Postgres URL — in local dev the `vite-plugin-neon-new` plugin provisions a claimable database for you

### 2. Install

```bash
bun install
```

### 3. Configure environment variables

Copy `.env.example` to `.env` and fill in the values you care about. The example file is the source of truth; the key ones are:

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL`, `DATABASE_URL_DIRECT`, `DATABASE_URL_POOLER` | Neon Postgres connection strings (auto-populated by the dev plugin on first run) |
| `BETTER_AUTH_URL` | Base URL the browser hits; defaults to `http://localhost:3001` |
| `BETTER_AUTH_SECRET` | Required Better Auth secret — generate with `bunx --bun @better-auth/cli secret` |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google OAuth credentials for sign-in and the Gmail connector |
| `GOOGLE_PUBSUB_TOPIC_NAME`, `GMAIL_WEBHOOK_SECRET` | Optional Gmail Pub/Sub auto-sync config (`/api/webhooks/gmail`) |
| `OPENAI_API_KEY`, `MASTRA_MODEL` | OpenAI key for `/api/chat` and the Mastra agent (default model `openai/gpt-4.1-mini`) |
| `SENDBLUE_WEBHOOK_SECRET` | Shared secret for inbound Sendblue webhook (`/api/webhooks/sendblue`) |

Register these Google OAuth redirect URIs in the Google Cloud console:

- `{BETTER_AUTH_URL}/api/auth/callback/google`
- `{BETTER_AUTH_URL}/api/auth/oauth2/callback/google_gmail_connector`

### 4. Run the app

```bash
bun run dev
```

`scripts/dev.ts` picks the first free port starting from `3001` for Vite, then spawns Nitro on the next free port and proxies `/api/*` through to it. The URL printed in the terminal is the one to open in your browser. The first run also provisions a claimable Neon database (expires after 72 hours) and writes its connection strings into `.env`.

### 5. Run the Mastra agent (optional)

The Mastra service is a separate workspace. It's not required to use the app, but it's useful when iterating on agents.

```bash
bun run mastra:dev
```

This starts Mastra Studio + the agent API on `http://localhost:4111` using the same root `.env` file.

## Scripts

Scripts are defined in `package.json` and run via Bun:

| Script | What it does |
| --- | --- |
| `bun run dev` | Starts Vite + Nitro with automatic port selection |
| `bun run build` | Builds the Vite client bundle and the Nitro server |
| `bun run preview` | Runs the Nitro production preview server |
| `bun run start` | Boots the built Nitro server from `.output/server/index.mjs` |
| `bun run test` | Runs the Vitest suite |
| `bun run lint` / `format` / `check` | Biome linting, formatting, and combined check |
| `bun run db:generate` | Generates Better Auth schema (`scripts/better-auth-generate.ts`) |
| `bun run db:migrate` | Applies Better Auth migrations (`scripts/better-auth-migrate.ts`) |
| `bun run seed:contacts` | Seeds demo contacts (`scripts/seed-contacts.ts`) |
| `bun run mastra:dev` / `mastra:build` | Dev + build for `apps/mastra` |

## Routing

File-based routes live in `src/routes`. The generated route tree (`src/routeTree.gen.ts`) is committed and updated automatically by the TanStack Router Vite plugin. Top-level routes:

- `/` — redirects to `/home` if signed in, otherwise `/sign-in`
- `/sign-in` — Better Auth sign-in
- `/home` — authenticated layout with sidebar tabs
  - `/home/` — AI chat + daily priorities
  - `/home/contacts` — contacts list
  - `/home/emails` — Gmail-synced email view
  - `/home/messages` — Sendblue inbound messages
  - `/home/profile` — account + integrations
- `/privacy`, `/terms` — legal pages

Follow the patterns in `AGENTS.md` when adding data: prefer route loaders and TanStack Query over ad-hoc `useEffect` fetches, and colocate query keys with invalidation.

## API routes

Nitro handlers under `server/routes/api`:

- `auth/[...auth].ts` — Better Auth catch-all (sessions, OAuth, Gmail connector callback)
- `chat.post.ts` — AI chat completion used by the home page
- `contacts.get.ts` / `contacts.post.ts` — list and create contacts
- `messages.get.ts` — list inbound messages
- `gmail/connect.post.ts` — start the Gmail OAuth flow
- `gmail/status.get.ts` — Gmail connection + sync status
- `gmail/sync.post.ts` — trigger a Gmail sync run
- `webhooks/gmail.post.ts` — Gmail Pub/Sub push endpoint
- `webhooks/sendblue.post.ts` — Sendblue inbound messages

## Styling

Tailwind CSS v4 is wired up via `@tailwindcss/vite` and imported from `src/styles.css`. Use shadcn to add new primitives:

```bash
pnpm dlx shadcn@latest add button
```

## Observability

Sentry is initialized in `src/router.tsx` for error collection. When you add a server function, wrap its work in `Sentry.startSpan` for instrumentation — see the rules in `.cursorrules` for the exact pattern.

## Testing

```bash
bun run test
```

Tests live next to the code they cover (`*.test.ts`) and use Vitest with jsdom + Testing Library.

## Deploying

Run `bun run build` to produce the Vite client and the Nitro server bundle, then `bun run start` (or `bun run preview`) to boot `.output/server/index.mjs`. Configure the same environment variables in your hosting provider and make sure `BETTER_AUTH_URL` matches the deployed origin.

## Learn more

- [TanStack Start](https://tanstack.com/start) — framework docs
- [Better Auth](https://www.better-auth.com) — sessions, OAuth, plugins
- [Mastra](https://mastra.ai) — agent framework used in `apps/mastra`
- [Neon](https://neon.tech) — Postgres provider used in dev and prod
- [Sendblue](https://sendblue.co) — iMessage / SMS messaging API
