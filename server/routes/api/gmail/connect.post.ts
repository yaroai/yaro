import {
	appendResponseHeader,
	createError,
	defineEventHandler,
	getRequestURL,
	readBody,
	setResponseHeader,
	setResponseStatus,
} from "h3";
import { auth } from "#/lib/auth";
import { GMAIL_PROVIDER_ID, GMAIL_SCOPES, isGoogleGmailConfigured } from "#/lib/gmail-oauth";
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
	status_code?: number;
	user_id?: string;
};

export default defineEventHandler(async (event) => {
	const startedAt = Date.now();
	const logState: LogState = {
		method: "POST",
		path: "/api/gmail/connect",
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

		if (!isGoogleGmailConfigured()) {
			logState.outcome = "misconfigured";
			logState.status_code = 503;
			throw createError({
				message: "Google Gmail OAuth is not configured on this server.",
				statusCode: 503,
			});
		}

		const requestUrl = getRequestURL(event);
		const body = ((await readBody(event).catch(() => null)) ?? null) as {
			callbackURL?: string;
			errorCallbackURL?: string;
		} | null;
		const callbackUrl = resolveCallbackUrl(
			body?.callbackURL,
			requestUrl.origin,
			"/home/emails",
		);
		const errorCallbackUrl = resolveCallbackUrl(
			body?.errorCallbackURL,
			requestUrl.origin,
			"/home/emails?gmail=error",
		);
		const result = await auth.api.oAuth2LinkAccount({
			headers: event.req.headers,
			body: {
				providerId: GMAIL_PROVIDER_ID,
				callbackURL: callbackUrl.toString(),
				errorCallbackURL: errorCallbackUrl.toString(),
				scopes: [...GMAIL_SCOPES],
			},
			returnHeaders: true,
			returnStatus: true,
		});

		if (result.headers) {
			result.headers.forEach((value, key) => {
				if (key.toLowerCase() === "set-cookie") {
					appendResponseHeader(event, key, value);
					return;
				}

				setResponseHeader(event, key, value);
			});
		}

		if (typeof result.status === "number") {
			setResponseStatus(event, result.status);
		}

		logState.outcome = "success";
		logState.status_code = 200;
		logState.user_id = session.user.id;

		return result.response;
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
			"gmail.connect",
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

function resolveCallbackUrl(
	providedUrl: string | undefined,
	origin: string,
	fallbackPath: string,
) {
	if (providedUrl?.trim()) {
		try {
			return new URL(providedUrl, origin);
		} catch {
			// Fall back to the default path below.
		}
	}

	return new URL(fallbackPath, origin);
}
