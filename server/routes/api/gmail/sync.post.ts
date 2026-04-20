import { createError, defineEventHandler, readBody } from "h3";
import { auth } from "#/lib/auth";
import { getGmailSyncOverviewForUser, syncGmailForUser } from "#/server/gmail";
import { logger } from "#/server/logger";

type SyncReason = "manual" | "onboarding";

type LogState = {
	duration_ms?: number;
	error?: {
		message: string;
		name: string;
	};
	method: string;
	outcome?: string;
	path: string;
	reason?: SyncReason;
	status_code?: number;
	synced_count?: number;
	user_id?: string;
};

export default defineEventHandler(async (event) => {
	const startedAt = Date.now();
	const logState: LogState = {
		method: "POST",
		path: "/api/gmail/sync",
	};

	try {
		const session = await auth.api.getSession({
			headers: event.req.headers,
		});

		if (!session?.user) {
			logState.outcome = "unauthorized";
			logState.status_code = 401;
			throw createError({
				message: "Unauthorized",
				statusCode: 401,
			});
		}

		logState.user_id = session.user.id;
		const body = ((await readBody(event).catch(() => null)) ?? null) as
			| {
					reason?: string;
			  }
			| null;
		const reason: SyncReason =
			body?.reason === "onboarding" ? "onboarding" : "manual";
		logState.reason = reason;

		const overview = await getGmailSyncOverviewForUser({
			headers: event.req.headers,
			userId: session.user.id,
			limit: 1,
		});
		if (!overview.connected) {
			logState.outcome = "not_connected";
			logState.status_code = 400;
			throw createError({
				message: "Connect Gmail before running a sync.",
				statusCode: 400,
			});
		}

		const result = await syncGmailForUser({
			headers: event.req.headers,
			reason,
			userId: session.user.id,
		});

		logState.outcome = "success";
		logState.status_code = 200;
		logState.synced_count = result.syncedCount;

		return result;
	} catch (error) {
		const normalized = normalizeError(error);

		logState.error = normalized.error;
		logState.outcome ??= "error";
		logState.status_code ??= normalized.statusCode;

		throw createError({
			message: normalized.error.message,
			statusCode: normalized.statusCode,
		});
	} finally {
		logState.duration_ms = Date.now() - startedAt;
		(loggerMethod(logState.status_code) === "error" ? logger.error : logger.info)(
			logState.reason === "onboarding"
				? "gmail.sync.onboarding"
				: "gmail.sync.manual",
			logState,
		);
	}
});

function loggerMethod(statusCode = 200) {
	return statusCode >= 500 ? "error" : "info";
}

function normalizeError(error: unknown) {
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
