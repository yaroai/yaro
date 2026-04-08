import { Pool } from "@neondatabase/serverless";
import { betterAuth } from "better-auth";

const connectionString =
	process.env.DATABASE_URL_DIRECT ?? process.env.DATABASE_URL;
const isProduction = process.env.NODE_ENV === "production";
const localAppOrigin = process.env.SERVER_URL ?? "http://localhost:3001";
const baseURL = isProduction
	? process.env.SERVER_URL ?? process.env.BETTER_AUTH_URL
	: localAppOrigin;
const trustedOrigins = isProduction
	? undefined
	: [localAppOrigin, "http://127.0.0.1:3001", "http://[::1]:3001"];

const database = connectionString ? new Pool({ connectionString }) : undefined;

export const auth = betterAuth({
	database,
	...(baseURL ? { baseURL } : {}),
	...(trustedOrigins ? { trustedOrigins } : {}),
	user: {
		additionalFields: {
			hasSeenOnboarding: {
				type: "boolean",
				required: false,
			},
		},
	},
	emailAndPassword: {
		enabled: true,
		requireEmailVerification: false,
	},
});
