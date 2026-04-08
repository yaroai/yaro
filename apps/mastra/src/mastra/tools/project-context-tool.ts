import { createTool } from "@mastra/core/tools";
import { z } from "zod";

const projectContext = [
  "Repository: yaro",
  "Frontend: React 19 + Vite + TanStack Router",
  "Server: Nitro",
  "Auth: Better Auth",
  "Database: Neon Postgres",
  "Primary focus: outreach, calls, messages, leads, and email workflows",
].join("\n");

export const projectContextTool = createTool({
  id: "get-project-context",
  description: "Return a short summary of the Yaro application and repo stack.",
  inputSchema: z
    .object({
      topic: z
        .string()
        .optional()
        .describe("Optional topic to focus the summary on, such as auth or messaging."),
    })
    .optional(),
  outputSchema: z.object({
    summary: z.string(),
  }),
  execute: async (input) => {
    const topic = input?.topic?.trim();

    if (!topic) {
      return { summary: projectContext };
    }

    return {
      summary: `${projectContext}\nFocused topic: ${topic}`,
    };
  },
});
