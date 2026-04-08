import { Mastra } from "@mastra/core";

import { yaroAgent } from "./agents/yaro-agent";

export const mastra = new Mastra({
  agents: {
    yaroAgent,
  },
  server: {
    host: "0.0.0.0",
    port: 4111,
    build: {
      openAPIDocs: true,
      swaggerUI: true,
    },
  },
});
