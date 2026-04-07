import { defineConfig } from "vite";
import { devtools } from "@tanstack/devtools-vite";
import tanstackRouter from "@tanstack/router-plugin/vite";
import tsconfigPaths from "vite-tsconfig-paths";

import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import neon from "./neon-vite-plugin.ts";

const config = defineConfig(({ command }) => ({
	plugins: [
		command === "serve" ? tanstackRouter() : null,
		command === "serve" ? devtools() : null,
		neon,
		tsconfigPaths({ projects: ["./tsconfig.json"] }),
		tailwindcss(),
		viteReact({
			babel: {
				plugins: ["babel-plugin-react-compiler"],
			},
		}),
	].filter(Boolean),
	server: {
		proxy: {
			"/api": "http://127.0.0.1:3001",
		},
	},
}));

export default config;
