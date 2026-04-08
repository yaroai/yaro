import { Agent } from "@mastra/core/agent";

import { projectContextTool } from "../tools/project-context-tool";

const defaultModel = process.env.MASTRA_MODEL ?? "openai/gpt-4.1-mini";

export const yaroAgent = new Agent({
  id: "yaro-agent",
  name: "Yaro Agent",
  description: "A basic assistant for questions and drafting work around the Yaro app.",
  instructions: `
You are the starter Mastra agent for the Yaro monorepo.

Your job is to help with:
- answering basic questions about the product and repository
- drafting short internal or customer-facing copy
- suggesting next implementation steps

When repository context would help, call the get-project-context tool first.
Keep answers concise and practical. If you are missing details, say what is missing instead of inventing facts.
`,
  model: defaultModel,
  tools: {
    projectContextTool,
  },
});
