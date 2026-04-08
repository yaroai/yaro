# Yaro Mastra Server

This package runs a separate Mastra server inside the monorepo.

## Run it

From the repo root:

```bash
bun run mastra:dev
```

That starts Mastra Studio and the API server on `http://localhost:4111`.

## Environment

Use the root `.env` file. At minimum, set:

```bash
OPENAI_API_KEY=...
MASTRA_MODEL=openai/gpt-4.1-mini
```

`MASTRA_MODEL` is optional. The default is `openai/gpt-4.1-mini`.

## Files

- `src/mastra/index.ts`: Mastra entrypoint
- `src/mastra/agents/yaro-agent.ts`: the starter agent
- `src/mastra/tools/project-context-tool.ts`: a small example tool
