import { createError, defineEventHandler, readBody } from "h3";
import { z } from "zod";
import { auth } from "../../../src/lib/auth.ts";
import { logger } from "../../../src/server/logger.ts";

const chatRequestSchema = z.object({
	messages: z
		.array(
			z.object({
				content: z.string().trim().min(1),
				role: z.enum(["assistant", "user"]),
			}),
		)
		.min(1),
});

type LogState = {
	duration_ms?: number;
	error?: {
		message: string;
		name: string;
	};
	method: string;
	model?: string;
	outcome?: string;
	path: string;
	status_code?: number;
	user_id?: string;
};

const systemPrompt = [
	"You are Yaro's assistant inside the authenticated workspace.",
	"Reply in a concise, practical chatbot style.",
	"Help with outreach, calls, messages, leads, and email workflow questions when relevant.",
	"If information is missing, say so directly instead of inventing details.",
	'When the user message is exactly "Generate today\'s priorities", reply with a short, dated list of 3–5 concrete priorities for their day (no extra preamble).',
].join(" ");

export default defineEventHandler(async (event) => {
	const startedAt = Date.now();
	const model = normalizeOpenAIModel(process.env.MASTRA_MODEL);
	const logState: LogState = {
		method: "POST",
		model,
		path: "/api/chat",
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

		const body = chatRequestSchema.parse(await readBody(event));
		const message = await generateAssistantReply(body.messages, model);

		logState.outcome = "success";
		logState.status_code = 200;

		return { message };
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
			"chat.reply",
			logState,
		);
	}
});

async function generateAssistantReply(
	messages: Array<{ content: string; role: "assistant" | "user" }>,
	model: string,
) {
	const apiKey = process.env.OPENAI_API_KEY;
	if (!apiKey) {
		const latestUserMessage = [...messages]
			.reverse()
			.find((message) => message.role === "user");

		return latestUserMessage
			? `I received: "${latestUserMessage.content}". Add OPENAI_API_KEY in your environment to enable real assistant responses.`
			: "Add OPENAI_API_KEY in your environment to enable real assistant responses.";
	}

	const response = await fetch("https://api.openai.com/v1/chat/completions", {
		body: JSON.stringify({
			messages: [
				{
					content: systemPrompt,
					role: "system",
				},
				...messages,
			],
			model,
		}),
		headers: {
			authorization: `Bearer ${apiKey}`,
			"content-type": "application/json",
		},
		method: "POST",
	});

	if (!response.ok) {
		const errorText = await response.text();
		throw createError({
			message: `OpenAI request failed: ${errorText || response.statusText}`,
			statusCode: 502,
		});
	}

	const payload = (await response.json()) as {
		choices?: Array<{
			message?: {
				content?: string;
			};
		}>;
	};

	const content = payload.choices?.[0]?.message?.content?.trim();
	if (!content) {
		throw createError({
			message: "The assistant returned an empty response.",
			statusCode: 502,
		});
	}

	return content;
}

function normalizeOpenAIModel(rawModel?: string) {
	if (!rawModel) {
		return "gpt-4.1-mini";
	}

	return rawModel.startsWith("openai/") ? rawModel.slice("openai/".length) : rawModel;
}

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
		return {
			error: {
				message: "Invalid chat request.",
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
