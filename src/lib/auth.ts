import { Pool } from "@neondatabase/serverless";
import { betterAuth } from "better-auth";

const connectionString =
	process.env.DATABASE_URL_DIRECT ?? process.env.DATABASE_URL;

const database = connectionString ? new Pool({ connectionString }) : undefined;

export const auth = betterAuth({
	database,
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
