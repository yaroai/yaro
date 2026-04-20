import { Pool } from "@neondatabase/serverless";
import { betterAuth } from "better-auth";
import { genericOAuth } from "better-auth/plugins/generic-oauth";
import {
	GMAIL_PROVIDER_ID,
	GMAIL_SCOPES,
	getGoogleGmailOAuthConfig,
} from "#/lib/gmail-oauth";

const connectionString =
	process.env.DATABASE_URL_DIRECT ?? process.env.DATABASE_URL;
const isProduction = process.env.NODE_ENV === "production";
const defaultLocalAppOrigin = "http://localhost:3001";
const localAppOrigin =
	process.env.SERVER_URL ??
	process.env.BETTER_AUTH_URL ??
	defaultLocalAppOrigin;
const baseURL = isProduction
	? (process.env.SERVER_URL ?? process.env.BETTER_AUTH_URL)
	: localAppOrigin;
const trustedOrigins = isProduction
	? undefined
	: getLocalTrustedOrigins(localAppOrigin);
const googleGmailOAuthConfig = getGoogleGmailOAuthConfig();
const googleSocialProvider = googleGmailOAuthConfig
	? {
			google: {
				clientId: googleGmailOAuthConfig.clientId,
				clientSecret: googleGmailOAuthConfig.clientSecret,
				accessType: "offline" as const,
				prompt: "select_account consent" as const,
			},
		}
	: undefined;

const database = connectionString ? new Pool({ connectionString }) : undefined;

function getLocalTrustedOrigins(origin: string) {
	const normalizedOrigin = new URL(origin).origin;
	const url = new URL(normalizedOrigin);
	const port = url.port ? `:${url.port}` : "";
	const hosts = new Set([url.hostname, "localhost", "127.0.0.1", "[::1]"]);

	return [...hosts].map((host) => `${url.protocol}//${host}${port}`);
}

export const auth = betterAuth({
	database,
	...(baseURL ? { baseURL } : {}),
	...(trustedOrigins ? { trustedOrigins } : {}),
	account: {
		accountLinking: {
			enabled: true,
			trustedProviders: ["google"],
			updateUserInfoOnLink: false,
		},
	},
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
	...(googleSocialProvider ? { socialProviders: googleSocialProvider } : {}),
	plugins: [
		...(googleGmailOAuthConfig
			? [
					genericOAuth({
						config: [
							{
								providerId: GMAIL_PROVIDER_ID,
								discoveryUrl:
									"https://accounts.google.com/.well-known/openid-configuration",
								clientId: googleGmailOAuthConfig.clientId,
								clientSecret: googleGmailOAuthConfig.clientSecret,
								scopes: [...GMAIL_SCOPES],
								pkce: true,
								accessType: "offline",
								prompt: "select_account consent" as const,
								authorizationUrlParams: {
									include_granted_scopes: "true",
								},
							},
						],
					}),
				]
			: []),
	],
});
