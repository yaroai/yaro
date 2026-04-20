import tailwindcss from "@tailwindcss/vite";
import { devtools } from "@tanstack/devtools-vite";
import tanstackRouter from "@tanstack/router-plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import tsconfigPaths from "vite-tsconfig-paths";
import neon from "./neon-vite-plugin.ts";

const config = defineConfig(({ command }) => ({
	server:
		command === "serve" && process.env.DEV_BACKEND_URL
			? {
					host: "0.0.0.0",
					proxy: {
						"/api": {
							target: process.env.DEV_BACKEND_URL,
						},
					},
				}
			: undefined,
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
}));

export default config;
