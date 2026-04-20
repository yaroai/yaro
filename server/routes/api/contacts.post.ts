import { createError, defineEventHandler, readBody, setResponseStatus } from "h3";
import { z } from "zod";
import { auth } from "#/lib/auth";
import { insertContact } from "#/server/contacts-store";
import { logger } from "#/server/logger";

const createBodySchema = z.object({
	email: z.string().trim().optional(),
	name: z.string().trim().min(1, "Name is required."),
	phoneNumber: z.string().trim().optional(),
});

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

function emptyToNull(value: string | undefined) {
	const t = value?.trim();
	return t && t.length > 0 ? t : null;
}

export default defineEventHandler(async (event) => {
	const startedAt = Date.now();
	const logState: LogState = {
		method: "POST",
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

		const parsed = createBodySchema.parse(await readBody(event));
		const contact = await insertContact({
			email: emptyToNull(parsed.email),
			name: parsed.name,
			phoneNumber: emptyToNull(parsed.phoneNumber),
		});

		logState.outcome = "success";
		logState.status_code = 201;
		setResponseStatus(event, 201);

		return { contact };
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
			"contacts.create",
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

	if (error instanceof z.ZodError) {
		const first = error.issues[0];
		return {
			error: {
				message: first?.message ?? "Invalid request.",
				name: error.name,
			},
			statusCode: 400,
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
