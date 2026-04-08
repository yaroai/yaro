import { timingSafeEqual } from "node:crypto";
import {
	createError,
	defineEventHandler,
	getHeader,
	getRequestHost,
	getRequestIP,
	readBody,
} from "h3";
import { ZodError } from "zod";
import {
	normalizeSendblueInboundMessage,
	sendblueInboundWebhookSchema,
} from "../../../../src/lib/sendblue.ts";
import { logger } from "../../../../src/server/logger.ts";
import { upsertInboundMessage } from "../../../../src/server/messages-store.ts";

type LogState = {
	content_length?: number;
	content_type?: string | null;
	customer_number?: string;
	date_sent?: string;
	date_updated?: string;
	duration_ms?: number;
	error?: {
		details?: unknown;
		message: string;
		name: string;
	};
	from_number?: string;
	group_id?: string | null;
	has_media?: boolean;
	host?: string;
	is_outbound?: boolean;
	message_handle?: string;
	message_type?: string | null;
	method: string;
	outcome?: string;
	participants_count?: number;
	path: string;
	request_ip?: string;
	request_payload_keys?: string[];
	secret_header_present?: boolean;
	sendblue_number?: string | null;
	service?: string | null;
	status_code?: number;
	webhook_status?: string;
};

export default defineEventHandler(async (event) => {
	const startedAt = Date.now();
	const logState: LogState = {
		content_type: getHeader(event, "content-type"),
		host: getRequestHost(event),
		method: "POST",
		path: "/api/webhooks/sendblue",
		request_ip: getRequestIP(event) ?? undefined,
		secret_header_present: Boolean(getHeader(event, "sb-signing-secret")),
	};

	try {
		assertWebhookSecret(event);

		const body = (await readBody(event)) as Record<string, unknown>;
		logState.request_payload_keys = Object.keys(body).sort();

		const payload = sendblueInboundWebhookSchema.parse(body);
		const message = normalizeSendblueInboundMessage(payload);

		logState.content_length = message.content.length;
		logState.customer_number = message.customerNumber;
		logState.date_sent = message.dateSent;
		logState.date_updated = message.dateUpdated;
		logState.from_number = message.fromNumber;
		logState.group_id = message.groupId;
		logState.has_media = Boolean(message.mediaUrl);
		logState.is_outbound = message.isOutbound;
		logState.message_handle = message.messageHandle;
		logState.message_type = message.messageType;
		logState.participants_count = message.participants.length;
		logState.sendblue_number = message.sendblueNumber;
		logState.service = message.service;
		logState.webhook_status = message.status;

		await upsertInboundMessage(message);

		logState.outcome = "success";
		logState.status_code = 200;

		return {
			ok: true,
		};
	} catch (error) {
		const normalized = normalizeError(error);

		logState.error = normalized.error;
		logState.outcome ??= "error";
		logState.status_code ??= normalized.statusCode;

		throw error;
	} finally {
		logState.duration_ms = Date.now() - startedAt;
		(loggerMethod(logState.status_code) === "error" ? logger.error : logger.info)(
			"sendblue.receive",
			logState,
		);
	}
});

function assertWebhookSecret(event: Parameters<typeof defineEventHandler>[0]) {
	const expectedSecret = process.env.SENDBLUE_WEBHOOK_SECRET;

	if (!expectedSecret) {
		throw createError({
			message: "SENDBLUE_WEBHOOK_SECRET is not configured",
			statusCode: 500,
		});
	}

	const providedSecret = getHeader(event, "sb-signing-secret");

	if (!providedSecret || !safeEqual(expectedSecret, providedSecret)) {
		throw createError({
			message: "Invalid Sendblue webhook secret",
			statusCode: 401,
		});
	}
}

function safeEqual(expected: string, provided: string) {
	const expectedBuffer = Buffer.from(expected);
	const providedBuffer = Buffer.from(provided);

	if (expectedBuffer.length !== providedBuffer.length) {
		return false;
	}

	return timingSafeEqual(expectedBuffer, providedBuffer);
}

function loggerMethod(statusCode = 200) {
	return statusCode >= 500 ? "error" : "info";
}

function normalizeError(error: unknown) {
	if (error instanceof ZodError) {
		return {
			error: {
				details: error.issues.map((issue) => ({
					code: issue.code,
					message: issue.message,
					path: issue.path,
				})),
				message: "Invalid Sendblue webhook payload",
				name: error.name,
			},
			statusCode: 400,
		};
	}

	if (
		typeof error === "object" &&
		error !== null &&
		"statusCode" in error &&
		typeof error.statusCode === "number"
	) {
		return {
			error: {
				message:
					"message" in error && typeof error.message === "string"
						? error.message
						: "Request failed",
				name:
					"name" in error && typeof error.name === "string"
						? error.name
						: "Error",
			},
			statusCode: error.statusCode,
		};
	}

	if (error instanceof Error) {
		return {
			error: {
				message: error.message,
				name: error.name,
			},
			statusCode: 500,
		};
	}

	return {
		error: {
			message: "Unknown error",
			name: "Error",
		},
		statusCode: 500,
	};
}
