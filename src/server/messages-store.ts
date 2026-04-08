import type { QueryResultRow } from "@neondatabase/serverless";
import { getPool } from "#/db";
import type { InboundMessage, InboundMessageRecord } from "#/lib/sendblue";

const INBOUND_MESSAGES_TABLE_SQL = `
	CREATE TABLE IF NOT EXISTS inbound_messages (
		id BIGSERIAL PRIMARY KEY,
		message_handle TEXT NOT NULL UNIQUE,
		content TEXT NOT NULL,
		status TEXT NOT NULL,
		from_number TEXT NOT NULL,
		to_number TEXT NOT NULL,
		customer_number TEXT NOT NULL,
		sendblue_number TEXT,
		service TEXT,
		media_url TEXT,
		message_type TEXT,
		group_id TEXT,
		group_display_name TEXT,
		plan TEXT,
		send_style TEXT,
		opted_out BOOLEAN NOT NULL DEFAULT FALSE,
		participants TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
		is_outbound BOOLEAN NOT NULL DEFAULT FALSE,
		was_downgraded BOOLEAN,
		date_sent TIMESTAMPTZ NOT NULL,
		date_updated TIMESTAMPTZ NOT NULL,
		raw_payload JSONB NOT NULL,
		received_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
		updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
	);
	CREATE INDEX IF NOT EXISTS inbound_messages_date_sent_idx
		ON inbound_messages (date_sent DESC);
`;

let schemaReadyPromise: Promise<void> | null = null;

type InboundMessageRow = QueryResultRow & {
	content: string;
	customer_number: string;
	date_sent: Date;
	date_updated: Date;
	from_number: string;
	group_display_name: string | null;
	group_id: string | null;
	id: string | number;
	is_outbound: boolean;
	media_url: string | null;
	message_handle: string;
	message_type: string | null;
	opted_out: boolean;
	participants: string[] | null;
	plan: string | null;
	raw_payload: InboundMessage["rawPayload"];
	received_at: Date;
	send_style: string | null;
	sendblue_number: string | null;
	service: string | null;
	status: string;
	to_number: string;
	was_downgraded: boolean | null;
};

function getDatabase() {
	const pool = getPool();

	if (!pool) {
		throw new Error("DATABASE_URL or DATABASE_URL_DIRECT must be configured");
	}

	return pool;
}

export async function ensureInboundMessagesSchema() {
	if (!schemaReadyPromise) {
		schemaReadyPromise = (async () => {
			await getDatabase().query(INBOUND_MESSAGES_TABLE_SQL);
		})().catch((error) => {
			schemaReadyPromise = null;
			throw error;
		});
	}

	await schemaReadyPromise;
}

export async function listInboundMessages(
	limit = 200,
): Promise<InboundMessage[]> {
	await ensureInboundMessagesSchema();

	const result = await getDatabase().query<InboundMessageRow>(
		`
			SELECT
				id,
				message_handle,
				content,
				status,
				from_number,
				to_number,
				customer_number,
				sendblue_number,
				service,
				media_url,
				message_type,
				group_id,
				group_display_name,
				plan,
				send_style,
				opted_out,
				participants,
				is_outbound,
				was_downgraded,
				date_sent,
				date_updated,
				raw_payload,
				received_at
			FROM inbound_messages
			ORDER BY date_sent DESC
			LIMIT $1
		`,
		[limit],
	);

	return result.rows.map(mapInboundMessageRow);
}

export async function upsertInboundMessage(
	message: InboundMessageRecord,
): Promise<InboundMessage> {
	await ensureInboundMessagesSchema();

	const result = await getDatabase().query<InboundMessageRow>(
		`
			INSERT INTO inbound_messages (
				message_handle,
				content,
				status,
				from_number,
				to_number,
				customer_number,
				sendblue_number,
				service,
				media_url,
				message_type,
				group_id,
				group_display_name,
				plan,
				send_style,
				opted_out,
				participants,
				is_outbound,
				was_downgraded,
				date_sent,
				date_updated,
				raw_payload
			) VALUES (
				$1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15,
				$16::TEXT[], $17, $18, $19::TIMESTAMPTZ, $20::TIMESTAMPTZ, $21::JSONB
			)
			ON CONFLICT (message_handle) DO UPDATE SET
				content = EXCLUDED.content,
				status = EXCLUDED.status,
				from_number = EXCLUDED.from_number,
				to_number = EXCLUDED.to_number,
				customer_number = EXCLUDED.customer_number,
				sendblue_number = EXCLUDED.sendblue_number,
				service = EXCLUDED.service,
				media_url = EXCLUDED.media_url,
				message_type = EXCLUDED.message_type,
				group_id = EXCLUDED.group_id,
				group_display_name = EXCLUDED.group_display_name,
				plan = EXCLUDED.plan,
				send_style = EXCLUDED.send_style,
				opted_out = EXCLUDED.opted_out,
				participants = EXCLUDED.participants,
				is_outbound = EXCLUDED.is_outbound,
				was_downgraded = EXCLUDED.was_downgraded,
				date_sent = EXCLUDED.date_sent,
				date_updated = EXCLUDED.date_updated,
				raw_payload = EXCLUDED.raw_payload,
				updated_at = NOW()
			RETURNING
				id,
				message_handle,
				content,
				status,
				from_number,
				to_number,
				customer_number,
				sendblue_number,
				service,
				media_url,
				message_type,
				group_id,
				group_display_name,
				plan,
				send_style,
				opted_out,
				participants,
				is_outbound,
				was_downgraded,
				date_sent,
				date_updated,
				raw_payload,
				received_at
		`,
		[
			message.messageHandle,
			message.content,
			message.status,
			message.fromNumber,
			message.toNumber,
			message.customerNumber,
			message.sendblueNumber,
			message.service,
			message.mediaUrl,
			message.messageType,
			message.groupId,
			message.groupDisplayName,
			message.plan,
			message.sendStyle,
			message.optedOut,
			message.participants,
			message.isOutbound,
			message.wasDowngraded,
			message.dateSent,
			message.dateUpdated,
			JSON.stringify(message.rawPayload),
		],
	);

	return mapInboundMessageRow(result.rows[0]);
}

function mapInboundMessageRow(row: InboundMessageRow): InboundMessage {
	return {
		content: row.content,
		customerNumber: row.customer_number,
		dateSent: row.date_sent.toISOString(),
		dateUpdated: row.date_updated.toISOString(),
		fromNumber: row.from_number,
		groupDisplayName: row.group_display_name,
		groupId: row.group_id,
		id: Number(row.id),
		isOutbound: false,
		mediaUrl: row.media_url,
		messageHandle: row.message_handle,
		messageType: row.message_type,
		optedOut: row.opted_out,
		participants: row.participants ?? [],
		plan: row.plan,
		rawPayload: row.raw_payload,
		receivedAt: row.received_at.toISOString(),
		sendStyle: row.send_style,
		sendblueNumber: row.sendblue_number,
		service: row.service,
		status: row.status,
		toNumber: row.to_number,
		wasDowngraded: row.was_downgraded,
	};
}
