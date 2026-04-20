import { createError, defineEventHandler } from "h3";
import { auth } from "#/lib/auth";
import { listContacts } from "#/server/contacts-store";
import { logger } from "#/server/logger";

type LogState = {
	duration_ms?: number;
	error?: {
		message: string;
		name: string;
	};
	method: string;
	outcome?: string;
	path: string;
	row_count?: number;
	status_code?: number;
	user_id?: string;
};

export default defineEventHandler(async (event) => {
	const startedAt = Date.now();
	const logState: LogState = {
		method: "GET",
		path: "/api/contacts",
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

		const contacts = await listContacts();

		logState.outcome = "success";
		logState.row_count = contacts.length;
		logState.status_code = 200;

		return { contacts };
	} catch (error) {
		const normalized = normalizeError(error);

		logState.error = normalized.error;
		logState.outcome ??= "error";
		logState.status_code ??= normalized.statusCode;

		throw error;
	} finally {
		logState.duration_ms = Date.now() - startedAt;
		(loggerMethod(logState.status_code) === "error" ? logger.error : logger.info)(
			"contacts.list",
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
