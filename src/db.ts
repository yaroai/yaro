import { neon, Pool } from "@neondatabase/serverless";

const connectionString =
	process.env.DATABASE_URL_DIRECT ?? process.env.DATABASE_URL;

let client: ReturnType<typeof neon> | undefined;
let pool: Pool | undefined;

export function getClient() {
	if (!connectionString) {
		return undefined;
	}
	if (!client) {
		client = neon(connectionString);
	}
	return client;
}

export function getPool() {
	if (!connectionString) {
		return undefined;
	}
	if (!pool) {
		pool = new Pool({ connectionString });
	}
	return pool;
}
