import { createHmac, timingSafeEqual } from "node:crypto";
import type { QueryResultRow } from "@neondatabase/serverless";
import { getPool } from "#/db";
import { auth } from "#/lib/auth";
import { GMAIL_PROVIDER_ID, isGoogleGmailConfigured } from "#/lib/gmail-oauth";
import { logger } from "#/server/logger";

const GMAIL_SYNC_SCHEMA_SQL = `
	CREATE TABLE IF NOT EXISTS gmail_sync_states (
		user_id TEXT PRIMARY KEY,
		google_email TEXT,
		last_history_id TEXT,
		last_synced_at TIMESTAMPTZ,
		last_watch_expires_at TIMESTAMPTZ,
		last_watch_renewed_at TIMESTAMPTZ,
		last_sync_status TEXT NOT NULL DEFAULT 'never_synced',
		last_sync_error TEXT,
		created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
		updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
	);

	CREATE UNIQUE INDEX IF NOT EXISTS gmail_sync_states_google_email_idx
		ON gmail_sync_states (google_email)
		WHERE google_email IS NOT NULL;

	CREATE TABLE IF NOT EXISTS gmail_messages (
		id BIGSERIAL PRIMARY KEY,
		user_id TEXT NOT NULL,
		gmail_message_id TEXT NOT NULL,
		gmail_thread_id TEXT NOT NULL,
		history_id TEXT,
		subject TEXT,
		snippet TEXT,
		from_name TEXT,
		from_email TEXT,
		to_emails TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
		received_at TIMESTAMPTZ,
		label_ids TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
		body_text TEXT,
		raw_payload JSONB NOT NULL,
		synced_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
		created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
		updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
		UNIQUE (user_id, gmail_message_id)
	);

	CREATE INDEX IF NOT EXISTS gmail_messages_user_received_at_idx
		ON gmail_messages (user_id, received_at DESC NULLS LAST);
`;

const GOOGLE_WATCH_RENEWAL_LEAD_MS = 24 * 60 * 60 * 1_000;
const GMAIL_WEBHOOK_TOKEN_SCOPE = "gmail-pubsub";
const DEFAULT_GMAIL_MESSAGE_LIMIT = 50;

let schemaReadyPromise: Promise<void> | null = null;

type GmailSyncStateRow = QueryResultRow & {
	created_at: Date;
	google_email: string | null;
	last_history_id: string | null;
	last_sync_error: string | null;
	last_sync_status: string;
	last_synced_at: Date | null;
	last_watch_expires_at: Date | null;
	last_watch_renewed_at: Date | null;
	updated_at: Date;
	user_id: string;
};

type GmailMessageRow = QueryResultRow & {
	body_text: string | null;
	created_at: Date;
	from_email: string | null;
	from_name: string | null;
	gmail_message_id: string;
	gmail_thread_id: string;
	history_id: string | null;
	id: string | number;
	label_ids: string[] | null;
	raw_payload: Record<string, unknown>;
	received_at: Date | null;
	snippet: string | null;
	subject: string | null;
	synced_at: Date;
	to_emails: string[] | null;
	updated_at: Date;
	user_id: string;
};

type GmailProfileResponse = {
	emailAddress?: string;
	historyId?: string;
};

type GmailListMessagesResponse = {
	messages?: Array<{
		id?: string;
		threadId?: string;
	}>;
	nextPageToken?: string;
	resultSizeEstimate?: number;
};

type GmailHistoryResponse = {
	history?: Array<{
		historyId?: string;
		id?: string;
		messagesAdded?: Array<{
			message?: {
				id?: string;
			};
		}>;
		messagesDeleted?: Array<{
			message?: {
				id?: string;
			};
		}>;
	}>;
	historyId?: string;
	nextPageToken?: string;
};

type GmailMessageApiResponse = {
	historyId?: string;
	id: string;
	internalDate?: string;
	labelIds?: string[];
	payload?: GmailMessagePart;
	snippet?: string;
	threadId: string;
};

type GmailMessagePart = {
	body?: {
		data?: string;
	};
	headers?: Array<{
		name?: string;
		value?: string;
	}>;
	mimeType?: string;
	parts?: GmailMessagePart[];
};

type GmailWatchResponse = {
	expiration?: string;
	historyId?: string;
};

type GmailSyncStatus = "connected" | "error" | "never_synced" | "syncing";

export type SyncedGmailMessage = {
	bodyText: string | null;
	fromEmail: string | null;
	fromName: string | null;
	gmailMessageId: string;
	gmailThreadId: string;
	id: number;
	labelIds: string[];
	receivedAt: string | null;
	snippet: string | null;
	subject: string | null;
	syncedAt: string;
	toEmails: string[];
};

export type GmailSyncState = {
	googleEmail: string | null;
	lastHistoryId: string | null;
	lastSyncError: string | null;
	lastSyncStatus: GmailSyncStatus;
	lastSyncedAt: string | null;
	lastWatchExpiresAt: string | null;
	lastWatchRenewedAt: string | null;
	userId: string;
};

export type GmailSyncOverview = {
	autoSyncConfigured: boolean;
	autoSyncEnabled: boolean;
	configured: boolean;
	connected: boolean;
	googleEmail: string | null;
	lastHistoryId: string | null;
	lastSyncError: string | null;
	lastSyncStatus: GmailSyncStatus | "disconnected";
	lastSyncedAt: string | null;
	lastWatchExpiresAt: string | null;
	messageCount: number;
	messages: SyncedGmailMessage[];
	scopes: string[];
};

type UpsertSyncStateInput = {
	googleEmail?: string | null;
	lastHistoryId?: string | null;
	lastSyncError?: string | null;
	lastSyncStatus?: GmailSyncStatus;
	lastSyncedAt?: Date | null;
	lastWatchExpiresAt?: Date | null;
	lastWatchRenewedAt?: Date | null;
	userId: string;
};

type ParsedGmailMessage = {
	bodyText: string | null;
	fromEmail: string | null;
	fromName: string | null;
	gmailMessageId: string;
	gmailThreadId: string;
	historyId: string | null;
	labelIds: string[];
	rawPayload: GmailMessageApiResponse;
	receivedAt: Date | null;
	snippet: string | null;
	subject: string | null;
	toEmails: string[];
};

export function getGooglePubSubTopicName() {
	const value = process.env.GOOGLE_PUBSUB_TOPIC_NAME?.trim();
	return value ? value : null;
}

export function getGmailWebhookSecret() {
	const value = process.env.GMAIL_WEBHOOK_SECRET?.trim();
	return value ? value : null;
}

export function isGmailAutoSyncConfigured() {
	return Boolean(getGooglePubSubTopicName() && getGmailWebhookSecret());
}

export function createGmailPubSubVerificationToken(secret: string) {
	return Buffer.from(
		createHmac("sha256", secret).update(GMAIL_WEBHOOK_TOKEN_SCOPE).digest(),
	)
		.toString("base64")
		.replace(/\+/g, "-")
		.replace(/\//g, "_")
		.replace(/=+$/g, "");
}

export function timingSafeEqualText(left: string, right: string) {
	const leftBuffer = Buffer.from(left, "utf8");
	const rightBuffer = Buffer.from(right, "utf8");

	if (leftBuffer.length !== rightBuffer.length) {
		return false;
	}

	return timingSafeEqual(leftBuffer, rightBuffer);
}

export function parseGmailPubSubEnvelope(body: unknown) {
	const envelope =
		typeof body === "object" && body !== null && "message" in body
			? (body as {
					message?: {
						data?: string;
						messageId?: string;
					};
					subscription?: string;
				})
			: null;
	const encodedData = envelope?.message?.data;

	if (!encodedData) {
		throw new Error("Missing Gmail Pub/Sub payload.");
	}

	const decoded = Buffer.from(encodedData, "base64").toString("utf8");
	const parsed =
		typeof decoded === "string" ? (JSON.parse(decoded) as unknown) : null;

	if (
		typeof parsed !== "object" ||
		parsed === null ||
		!("emailAddress" in parsed) ||
		typeof parsed.emailAddress !== "string" ||
		!("historyId" in parsed) ||
		typeof parsed.historyId !== "string"
	) {
		throw new Error("Invalid Gmail Pub/Sub payload.");
	}

	return {
		emailAddress: parsed.emailAddress.trim().toLowerCase(),
		historyId: parsed.historyId.trim(),
		messageId: envelope?.message?.messageId ?? null,
		subscription:
			typeof envelope?.subscription === "string" ? envelope.subscription : null,
	};
}

export async function ensureGmailSchema() {
	if (!schemaReadyPromise) {
		schemaReadyPromise = (async () => {
			await getDatabase().query(GMAIL_SYNC_SCHEMA_SQL);
		})().catch((error) => {
			schemaReadyPromise = null;
			throw error;
		});
	}

	await schemaReadyPromise;
}

export async function getGmailSyncOverviewForUser(params: {
	headers: Headers;
	userId: string;
	limit?: number;
}) {
	await ensureGmailSchema();

	const [accounts, state, messages, messageCount] = await Promise.all([
		auth.api.listUserAccounts({
			headers: params.headers,
		}),
		getGmailSyncStateForUser(params.userId),
		listGmailMessagesForUser(
			params.userId,
			params.limit ?? DEFAULT_GMAIL_MESSAGE_LIMIT,
		),
		countGmailMessagesForUser(params.userId),
	]);

	const gmailAccount = accounts.find(
		(account) => account.providerId === GMAIL_PROVIDER_ID,
	);
	const autoSyncConfigured = isGmailAutoSyncConfigured();
	const watchExpiresAt =
		state?.lastWatchExpiresAt != null
			? new Date(state.lastWatchExpiresAt)
			: null;

	return {
		autoSyncConfigured,
		autoSyncEnabled:
			autoSyncConfigured &&
			watchExpiresAt != null &&
			watchExpiresAt.getTime() > Date.now(),
		configured: isGoogleGmailConfigured(),
		connected: gmailAccount != null,
		googleEmail: state?.googleEmail ?? null,
		lastHistoryId: state?.lastHistoryId ?? null,
		lastSyncError: state?.lastSyncError ?? null,
		lastSyncStatus:
			gmailAccount != null
				? (state?.lastSyncStatus ?? "never_synced")
				: "disconnected",
		lastSyncedAt: state?.lastSyncedAt ?? null,
		lastWatchExpiresAt: state?.lastWatchExpiresAt ?? null,
		messageCount,
		messages,
		scopes: gmailAccount?.scopes ?? [],
	} satisfies GmailSyncOverview;
}

export async function syncGmailForUser(params: {
	headers?: Headers;
	historyId?: string | null;
	reason: "manual" | "onboarding" | "webhook";
	userId: string;
}) {
	await ensureGmailSchema();

	if (!isGoogleGmailConfigured()) {
		throw new Error("Google Gmail OAuth is not configured on this server.");
	}

	await upsertGmailSyncState({
		userId: params.userId,
		lastSyncError: null,
		lastSyncStatus: "syncing",
	});

	try {
		const tokens = await auth.api.getAccessToken({
			...(params.headers ? { headers: params.headers } : {}),
			body: {
				providerId: GMAIL_PROVIDER_ID,
				userId: params.userId,
			},
		});
		const accessToken = tokens.accessToken?.trim();

		if (!accessToken) {
			throw new Error("Unable to retrieve a Gmail access token.");
		}

		const [profile, state] = await Promise.all([
			fetchJsonWithGmailAuth<GmailProfileResponse>({
				accessToken,
				url: "https://gmail.googleapis.com/gmail/v1/users/me/profile",
			}),
			getGmailSyncStateForUser(params.userId),
		]);
		const googleEmail = profile.emailAddress?.trim().toLowerCase() ?? null;
		const requestedHistoryId = params.historyId?.trim() ?? null;
		const storedHistoryId = state?.lastHistoryId ?? null;
		let latestHistoryId =
			requestedHistoryId ?? storedHistoryId ?? profile.historyId ?? null;
		let syncedCount = 0;
		let deletedCount = 0;
		let watchExpiresAt: Date | null = null;
		const startHistoryId = requestedHistoryId ?? storedHistoryId;

		if (startHistoryId) {
			try {
				const changes = await listIncrementalGmailChanges({
					accessToken,
					startHistoryId,
				});
				const parsedMessages = await fetchParsedGmailMessages({
					accessToken,
					messageIds: changes.addedMessageIds,
				});

				await Promise.all([
					upsertParsedGmailMessages(params.userId, parsedMessages),
					deleteGmailMessages(params.userId, changes.deletedMessageIds),
				]);

				syncedCount = parsedMessages.length;
				deletedCount = changes.deletedMessageIds.length;
				latestHistoryId = changes.latestHistoryId ?? latestHistoryId;
			} catch (error) {
				if (!isInvalidHistoryIdError(error)) {
					throw error;
				}

				const fallbackMessages = await fetchRecentParsedGmailMessages({
					accessToken,
					limit: DEFAULT_GMAIL_MESSAGE_LIMIT,
				});

				await upsertParsedGmailMessages(params.userId, fallbackMessages);
				syncedCount = fallbackMessages.length;
				latestHistoryId = profile.historyId ?? latestHistoryId;
			}
		} else {
			const fallbackMessages = await fetchRecentParsedGmailMessages({
				accessToken,
				limit: DEFAULT_GMAIL_MESSAGE_LIMIT,
			});

			await upsertParsedGmailMessages(params.userId, fallbackMessages);
			syncedCount = fallbackMessages.length;
			latestHistoryId = profile.historyId ?? latestHistoryId;
		}

		watchExpiresAt = await ensureGmailWatch({
			accessToken,
			currentWatchExpiresAt: state?.lastWatchExpiresAt ?? null,
			userId: params.userId,
		});

		const syncedAt = new Date();
		await upsertGmailSyncState({
			userId: params.userId,
			googleEmail,
			lastHistoryId: latestHistoryId,
			lastSyncError: null,
			lastSyncStatus: "connected",
			lastSyncedAt: syncedAt,
			...(watchExpiresAt
				? {
						lastWatchExpiresAt: watchExpiresAt,
						lastWatchRenewedAt: syncedAt,
					}
				: {}),
		});

		logger.info("gmail.sync", {
			auto_sync_enabled:
				watchExpiresAt != null && watchExpiresAt.getTime() > Date.now(),
			deleted_count: deletedCount,
			gmail_email: googleEmail,
			method: "server",
			outcome: "success",
			reason: params.reason,
			synced_count: syncedCount,
			user_id: params.userId,
		});

		return {
			deletedCount,
			googleEmail,
			lastHistoryId: latestHistoryId,
			lastSyncedAt: syncedAt.toISOString(),
			lastWatchExpiresAt: watchExpiresAt?.toISOString() ?? null,
			syncedCount,
		};
	} catch (error) {
		const message =
			error instanceof Error ? error.message : "Failed to sync Gmail messages.";

		await upsertGmailSyncState({
			userId: params.userId,
			lastSyncError: message,
			lastSyncStatus: "error",
		});

		logger.error("gmail.sync", {
			error: {
				message,
				name: error instanceof Error ? error.name : "Error",
			},
			method: "server",
			outcome: "error",
			reason: params.reason,
			user_id: params.userId,
		});

		throw error;
	}
}

export async function syncGmailForWebhookNotification(params: {
	emailAddress: string;
	historyId: string;
}) {
	await ensureGmailSchema();

	const state = await getGmailSyncStateForEmail(params.emailAddress);

	if (!state) {
		logger.info("gmail.webhook", {
			email_address: params.emailAddress,
			outcome: "ignored",
			reason: "connection_not_found",
		});
		return null;
	}

	return syncGmailForUser({
		historyId: params.historyId,
		reason: "webhook",
		userId: state.userId,
	});
}

async function getGmailSyncStateForUser(userId: string) {
	const result = await getDatabase().query<GmailSyncStateRow>(
		`
			SELECT
				user_id,
				google_email,
				last_history_id,
				last_synced_at,
				last_watch_expires_at,
				last_watch_renewed_at,
				last_sync_status,
				last_sync_error,
				created_at,
				updated_at
			FROM gmail_sync_states
			WHERE user_id = $1
			LIMIT 1
		`,
		[userId],
	);

	return result.rows[0] ? mapGmailSyncStateRow(result.rows[0]) : null;
}

async function getGmailSyncStateForEmail(emailAddress: string) {
	const result = await getDatabase().query<GmailSyncStateRow>(
		`
			SELECT
				user_id,
				google_email,
				last_history_id,
				last_synced_at,
				last_watch_expires_at,
				last_watch_renewed_at,
				last_sync_status,
				last_sync_error,
				created_at,
				updated_at
			FROM gmail_sync_states
			WHERE google_email = $1
			LIMIT 1
		`,
		[emailAddress],
	);

	return result.rows[0] ? mapGmailSyncStateRow(result.rows[0]) : null;
}

async function upsertGmailSyncState(input: UpsertSyncStateInput) {
	await getDatabase().query(
		`
			INSERT INTO gmail_sync_states (
				user_id,
				google_email,
				last_history_id,
				last_synced_at,
				last_watch_expires_at,
				last_watch_renewed_at,
				last_sync_status,
				last_sync_error,
				created_at,
				updated_at
			) VALUES (
				$1,
				$2,
				$3,
				$4::TIMESTAMPTZ,
				$5::TIMESTAMPTZ,
				$6::TIMESTAMPTZ,
				$7,
				$8,
				NOW(),
				NOW()
			)
			ON CONFLICT (user_id) DO UPDATE SET
				google_email = COALESCE(EXCLUDED.google_email, gmail_sync_states.google_email),
				last_history_id = COALESCE(EXCLUDED.last_history_id, gmail_sync_states.last_history_id),
				last_synced_at = COALESCE(EXCLUDED.last_synced_at, gmail_sync_states.last_synced_at),
				last_watch_expires_at = COALESCE(EXCLUDED.last_watch_expires_at, gmail_sync_states.last_watch_expires_at),
				last_watch_renewed_at = COALESCE(EXCLUDED.last_watch_renewed_at, gmail_sync_states.last_watch_renewed_at),
				last_sync_status = COALESCE(EXCLUDED.last_sync_status, gmail_sync_states.last_sync_status),
				last_sync_error = CASE
					WHEN EXCLUDED.last_sync_error IS NULL THEN NULL
					ELSE EXCLUDED.last_sync_error
				END,
				updated_at = NOW()
		`,
		[
			input.userId,
			input.googleEmail ?? null,
			input.lastHistoryId ?? null,
			input.lastSyncedAt ?? null,
			input.lastWatchExpiresAt ?? null,
			input.lastWatchRenewedAt ?? null,
			input.lastSyncStatus ?? null,
			input.lastSyncError ?? null,
		],
	);
}

async function countGmailMessagesForUser(userId: string) {
	const result = await getDatabase().query<{ count: number | string }>(
		`
			SELECT COUNT(*)::int AS count
			FROM gmail_messages
			WHERE user_id = $1
		`,
		[userId],
	);

	return Number(result.rows[0]?.count ?? 0);
}

async function listGmailMessagesForUser(userId: string, limit: number) {
	const result = await getDatabase().query<GmailMessageRow>(
		`
			SELECT
				id,
				user_id,
				gmail_message_id,
				gmail_thread_id,
				history_id,
				subject,
				snippet,
				from_name,
				from_email,
				to_emails,
				received_at,
				label_ids,
				body_text,
				raw_payload,
				synced_at,
				created_at,
				updated_at
			FROM gmail_messages
			WHERE user_id = $1
			ORDER BY received_at DESC NULLS LAST, synced_at DESC
			LIMIT $2
		`,
		[userId, limit],
	);

	return result.rows.map(mapGmailMessageRow);
}

async function upsertParsedGmailMessages(
	userId: string,
	messages: ParsedGmailMessage[],
) {
	await Promise.all(
		messages.map((message) =>
			getDatabase().query(
				`
					INSERT INTO gmail_messages (
						user_id,
						gmail_message_id,
						gmail_thread_id,
						history_id,
						subject,
						snippet,
						from_name,
						from_email,
						to_emails,
						received_at,
						label_ids,
						body_text,
						raw_payload,
						synced_at,
						created_at,
						updated_at
					) VALUES (
						$1,
						$2,
						$3,
						$4,
						$5,
						$6,
						$7,
						$8,
						$9::TEXT[],
						$10::TIMESTAMPTZ,
						$11::TEXT[],
						$12,
						$13::JSONB,
						NOW(),
						NOW(),
						NOW()
					)
					ON CONFLICT (user_id, gmail_message_id) DO UPDATE SET
						gmail_thread_id = EXCLUDED.gmail_thread_id,
						history_id = EXCLUDED.history_id,
						subject = EXCLUDED.subject,
						snippet = EXCLUDED.snippet,
						from_name = EXCLUDED.from_name,
						from_email = EXCLUDED.from_email,
						to_emails = EXCLUDED.to_emails,
						received_at = EXCLUDED.received_at,
						label_ids = EXCLUDED.label_ids,
						body_text = EXCLUDED.body_text,
						raw_payload = EXCLUDED.raw_payload,
						synced_at = NOW(),
						updated_at = NOW()
				`,
				[
					userId,
					message.gmailMessageId,
					message.gmailThreadId,
					message.historyId,
					message.subject,
					message.snippet,
					message.fromName,
					message.fromEmail,
					message.toEmails,
					message.receivedAt,
					message.labelIds,
					message.bodyText,
					JSON.stringify(message.rawPayload),
				],
			),
		),
	);
}

async function deleteGmailMessages(userId: string, messageIds: string[]) {
	if (messageIds.length === 0) {
		return;
	}

	await getDatabase().query(
		`
			DELETE FROM gmail_messages
			WHERE user_id = $1
				AND gmail_message_id = ANY($2::TEXT[])
		`,
		[userId, messageIds],
	);
}

async function fetchRecentParsedGmailMessages(params: {
	accessToken: string;
	limit: number;
}) {
	const messageIds = await listRecentGmailMessageIds(params);
	return fetchParsedGmailMessages({
		accessToken: params.accessToken,
		messageIds,
	});
}

async function fetchParsedGmailMessages(params: {
	accessToken: string;
	messageIds: string[];
}) {
	const messages = await Promise.all(
		params.messageIds.map(async (messageId) => {
			const payload = await fetchJsonWithGmailAuth<GmailMessageApiResponse>({
				accessToken: params.accessToken,
				url: `https://gmail.googleapis.com/gmail/v1/users/me/messages/${messageId}?format=full`,
			});

			return parseGmailMessage(payload);
		}),
	);

	return [...messages].sort(
		(left: ParsedGmailMessage, right: ParsedGmailMessage) => {
			const leftTime = left.receivedAt?.getTime() ?? 0;
			const rightTime = right.receivedAt?.getTime() ?? 0;
			return rightTime - leftTime;
		},
	);
}

async function listRecentGmailMessageIds(params: {
	accessToken: string;
	limit: number;
}) {
	const ids = new Set<string>();
	let nextPageToken: string | null = null;

	while (ids.size < params.limit) {
		const url = new URL(
			"https://gmail.googleapis.com/gmail/v1/users/me/messages",
		);
		url.searchParams.set(
			"maxResults",
			String(Math.min(50, params.limit - ids.size)),
		);
		url.searchParams.set("q", "-in:chats");
		if (nextPageToken) {
			url.searchParams.set("pageToken", nextPageToken);
		}

		const payload = await fetchJsonWithGmailAuth<GmailListMessagesResponse>({
			accessToken: params.accessToken,
			url: url.toString(),
		});

		for (const message of payload.messages ?? []) {
			if (message.id) {
				ids.add(message.id);
			}
		}

		if (!payload.nextPageToken || (payload.messages?.length ?? 0) === 0) {
			break;
		}

		nextPageToken = payload.nextPageToken;
	}

	return [...ids];
}

async function listIncrementalGmailChanges(params: {
	accessToken: string;
	startHistoryId: string;
}) {
	const addedMessageIds = new Set<string>();
	const deletedMessageIds = new Set<string>();
	let latestHistoryId: string | null = params.startHistoryId;
	let nextPageToken: string | null = null;

	while (true) {
		const url = new URL(
			"https://gmail.googleapis.com/gmail/v1/users/me/history",
		);
		url.searchParams.set("startHistoryId", params.startHistoryId);
		url.searchParams.set("maxResults", "100");
		if (nextPageToken) {
			url.searchParams.set("pageToken", nextPageToken);
		}

		const response = await fetch(url, {
			headers: {
				Authorization: `Bearer ${params.accessToken}`,
				accept: "application/json",
			},
		});

		if (!response.ok) {
			const text = await response.text();
			throw new Error(
				`Gmail history request failed with status ${response.status}: ${text || response.statusText}`,
			);
		}

		const payload = (await response.json()) as GmailHistoryResponse;
		latestHistoryId = payload.historyId?.trim() || latestHistoryId;

		for (const entry of payload.history ?? []) {
			latestHistoryId = entry.id?.trim() || latestHistoryId;

			for (const added of entry.messagesAdded ?? []) {
				if (added.message?.id) {
					addedMessageIds.add(added.message.id);
				}
			}

			for (const deleted of entry.messagesDeleted ?? []) {
				if (deleted.message?.id) {
					deletedMessageIds.add(deleted.message.id);
				}
			}
		}

		if (!payload.nextPageToken) {
			break;
		}

		nextPageToken = payload.nextPageToken;
	}

	return {
		addedMessageIds: [...addedMessageIds].filter(
			(messageId) => !deletedMessageIds.has(messageId),
		),
		deletedMessageIds: [...deletedMessageIds],
		latestHistoryId,
	};
}

async function ensureGmailWatch(params: {
	accessToken: string;
	currentWatchExpiresAt: string | null;
	userId: string;
}) {
	const topicName = getGooglePubSubTopicName();
	if (!topicName) {
		return null;
	}

	const currentWatchExpiresAt = params.currentWatchExpiresAt
		? new Date(params.currentWatchExpiresAt)
		: null;
	if (
		currentWatchExpiresAt &&
		currentWatchExpiresAt.getTime() > Date.now() + GOOGLE_WATCH_RENEWAL_LEAD_MS
	) {
		return currentWatchExpiresAt;
	}

	const response = await fetch(
		"https://gmail.googleapis.com/gmail/v1/users/me/watch",
		{
			method: "POST",
			headers: {
				Authorization: `Bearer ${params.accessToken}`,
				"Content-Type": "application/json",
			},
			body: JSON.stringify({
				topicName,
			}),
		},
	);

	if (!response.ok) {
		const text = await response.text();
		throw new Error(
			`Gmail watch setup failed with status ${response.status}: ${text || response.statusText}`,
		);
	}

	const payload = (await response.json()) as GmailWatchResponse;
	const watchExpiresAt = parseGoogleTimestamp(payload.expiration);

	await upsertGmailSyncState({
		userId: params.userId,
		lastHistoryId: payload.historyId?.trim() ?? null,
		lastWatchExpiresAt: watchExpiresAt,
		lastWatchRenewedAt: new Date(),
	});

	return watchExpiresAt;
}

function parseGmailMessage(
	payload: GmailMessageApiResponse,
): ParsedGmailMessage {
	const headers = payload.payload?.headers ?? [];
	const subject = readHeader(headers, "Subject");
	const from = parseSingleAddress(readHeader(headers, "From"));
	const toEmails = parseAddressList(readHeader(headers, "To"));

	return {
		bodyText: extractGmailBodyText(payload.payload),
		fromEmail: from.email,
		fromName: from.name,
		gmailMessageId: payload.id,
		gmailThreadId: payload.threadId,
		historyId: payload.historyId?.trim() ?? null,
		labelIds: payload.labelIds ?? [],
		rawPayload: payload,
		receivedAt:
			parseGoogleTimestamp(payload.internalDate) ??
			parseGoogleTimestamp(readHeader(headers, "Date")),
		snippet: payload.snippet?.trim() ?? null,
		subject: subject?.trim() ?? null,
		toEmails,
	};
}

function readHeader(
	headers: Array<{ name?: string; value?: string }>,
	name: string,
) {
	const match = headers.find(
		(header) => header.name?.toLowerCase() === name.toLowerCase(),
	);
	return match?.value ?? null;
}

function parseSingleAddress(value: string | null) {
	if (!value) {
		return {
			email: null,
			name: null,
		};
	}

	const emailMatch = value.match(/<([^>]+)>/);
	const email = emailMatch?.[1]?.trim() ?? value.trim();
	const name = emailMatch
		? value
				.replace(emailMatch[0], "")
				.replace(/(^"|"$)/g, "")
				.trim()
		: null;

	return {
		email,
		name: name || null,
	};
}

function parseAddressList(value: string | null) {
	if (!value) {
		return [];
	}

	return value
		.split(",")
		.map((part) => parseSingleAddress(part).email)
		.filter((entry): entry is string => Boolean(entry));
}

function extractGmailBodyText(part?: GmailMessagePart): string | null {
	if (!part) {
		return null;
	}

	if (part.mimeType === "text/plain" && part.body?.data) {
		return decodeBase64Url(part.body.data).trim() || null;
	}

	for (const child of part.parts ?? []) {
		const plainText = extractGmailBodyText(child);
		if (plainText) {
			return plainText;
		}
	}

	if (part.mimeType === "text/html" && part.body?.data) {
		return stripHtml(decodeBase64Url(part.body.data)).trim() || null;
	}

	for (const child of part.parts ?? []) {
		if (child.mimeType === "text/html" && child.body?.data) {
			return stripHtml(decodeBase64Url(child.body.data)).trim() || null;
		}
	}

	return null;
}

function decodeBase64Url(value: string) {
	const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
	const padding =
		normalized.length % 4 === 0 ? "" : "=".repeat(4 - (normalized.length % 4));
	return Buffer.from(`${normalized}${padding}`, "base64").toString("utf8");
}

function stripHtml(value: string) {
	return value
		.replace(/<style[\s\S]*?<\/style>/gi, " ")
		.replace(/<script[\s\S]*?<\/script>/gi, " ")
		.replace(/<[^>]+>/g, " ")
		.replace(/&nbsp;/gi, " ")
		.replace(/&amp;/gi, "&")
		.replace(/\s+/g, " ");
}

function parseGoogleTimestamp(value: string | null | undefined) {
	if (!value) {
		return null;
	}

	const numericValue = Number(value);
	if (Number.isFinite(numericValue)) {
		const milliseconds =
			value.length <= 10 ? numericValue * 1_000 : numericValue;
		const asDate = new Date(milliseconds);
		return Number.isNaN(asDate.getTime()) ? null : asDate;
	}

	const asDate = new Date(value);
	return Number.isNaN(asDate.getTime()) ? null : asDate;
}

function mapGmailSyncStateRow(row: GmailSyncStateRow): GmailSyncState {
	return {
		googleEmail: row.google_email,
		lastHistoryId: row.last_history_id,
		lastSyncError: row.last_sync_error,
		lastSyncStatus: normalizeSyncStatus(row.last_sync_status),
		lastSyncedAt: row.last_synced_at?.toISOString() ?? null,
		lastWatchExpiresAt: row.last_watch_expires_at?.toISOString() ?? null,
		lastWatchRenewedAt: row.last_watch_renewed_at?.toISOString() ?? null,
		userId: row.user_id,
	};
}

function mapGmailMessageRow(row: GmailMessageRow): SyncedGmailMessage {
	return {
		bodyText: row.body_text,
		fromEmail: row.from_email,
		fromName: row.from_name,
		gmailMessageId: row.gmail_message_id,
		gmailThreadId: row.gmail_thread_id,
		id: Number(row.id),
		labelIds: row.label_ids ?? [],
		receivedAt: row.received_at?.toISOString() ?? null,
		snippet: row.snippet,
		subject: row.subject,
		syncedAt: row.synced_at.toISOString(),
		toEmails: row.to_emails ?? [],
	};
}

function normalizeSyncStatus(value: string): GmailSyncStatus {
	if (value === "connected" || value === "error" || value === "syncing") {
		return value;
	}

	return "never_synced";
}

function isInvalidHistoryIdError(error: unknown) {
	if (!(error instanceof Error)) {
		return false;
	}

	return /status 404/i.test(error.message) && /history/i.test(error.message);
}

function getDatabase() {
	const pool = getPool();

	if (!pool) {
		throw new Error("DATABASE_URL or DATABASE_URL_DIRECT must be configured");
	}

	return pool;
}

async function fetchJsonWithGmailAuth<T>(params: {
	accessToken: string;
	url: string;
}) {
	const response = await fetch(params.url, {
		headers: {
			Authorization: `Bearer ${params.accessToken}`,
			accept: "application/json",
		},
	});

	if (!response.ok) {
		const text = await response.text();
		throw new Error(
			`Gmail request failed with status ${response.status}: ${text || response.statusText}`,
		);
	}

	return (await response.json()) as T;
}

export const __testUtils = {
	DEFAULT_GMAIL_MESSAGE_LIMIT,
	createGmailPubSubVerificationToken,
	decodeBase64Url,
	extractGmailBodyText,
	parseGmailMessage,
	parseGmailPubSubEnvelope,
	parseGoogleTimestamp,
};
