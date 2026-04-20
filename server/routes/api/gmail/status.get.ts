import { createError, defineEventHandler } from "h3";
import { auth } from "#/lib/auth";
import { getGmailSyncOverviewForUser } from "#/server/gmail";
import { logger } from "#/server/logger";

type LogState = {
	duration_ms?: number;
	error?: {
		message: string;
		name: string;
	};
	message_count?: number;
	method: string;
	outcome?: string;
	path: string;
	status_code?: number;
	user_id?: string;
};

export default defineEventHandler(async (event) => {
	const startedAt = Date.now();
	const logState: LogState = {
		method: "GET",
		path: "/api/gmail/status",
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

		const overview = await getGmailSyncOverviewForUser({
			headers: event.req.headers,
			userId: session.user.id,
		});

		logState.message_count = overview.messageCount;
		logState.outcome = "success";
		logState.status_code = 200;

		return overview;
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
			"gmail.status",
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
