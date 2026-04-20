import type { QueryResultRow } from "@neondatabase/serverless";
import { getPool } from "#/db";
import type { Contact } from "#/lib/contacts";

const CONTACTS_TABLE_SQL = `
	CREATE TABLE IF NOT EXISTS contacts (
		id BIGSERIAL PRIMARY KEY,
		name TEXT NOT NULL,
		email TEXT,
		phone_number TEXT,
		created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
		updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
	);
	CREATE INDEX IF NOT EXISTS contacts_name_idx
		ON contacts (LOWER(name));
`;

let schemaReadyPromise: Promise<void> | null = null;

type ContactRow = QueryResultRow & {
	email: string | null;
	id: string | number;
	name: string;
	phone_number: string | null;
};

function getDatabase() {
	const pool = getPool();

	if (!pool) {
		throw new Error("DATABASE_URL or DATABASE_URL_DIRECT must be configured");
	}

	return pool;
}

export async function ensureContactsSchema() {
	if (!schemaReadyPromise) {
		schemaReadyPromise = (async () => {
			await getDatabase().query(CONTACTS_TABLE_SQL);
		})().catch((error) => {
			schemaReadyPromise = null;
			throw error;
		});
	}

	await schemaReadyPromise;
}

export async function listContacts(limit = 500): Promise<Contact[]> {
	await ensureContactsSchema();

	const result = await getDatabase().query<ContactRow>(
		`
			SELECT
				id,
				name,
				email,
				phone_number
			FROM contacts
			ORDER BY LOWER(name) ASC, id ASC
			LIMIT $1
		`,
		[limit],
	);

	return result.rows.map((row) => ({
		email: row.email,
		id: Number(row.id),
		name: row.name,
		phoneNumber: row.phone_number,
	}));
}

export async function insertContact(input: {
	email: string | null;
	name: string;
	phoneNumber: string | null;
}): Promise<Contact> {
	await ensureContactsSchema();

	const result = await getDatabase().query<ContactRow>(
		`
			INSERT INTO contacts (name, email, phone_number)
			VALUES ($1, $2, $3)
			RETURNING id, name, email, phone_number
		`,
		[input.name, input.email, input.phoneNumber],
	);

	const row = result.rows[0];
	if (!row) {
		throw new Error("Failed to create contact.");
	}

	return {
		email: row.email,
		id: Number(row.id),
		name: row.name,
		phoneNumber: row.phone_number,
	};
}
