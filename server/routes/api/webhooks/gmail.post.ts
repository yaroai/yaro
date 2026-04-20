import { defineEventHandler, getRequestURL, readBody } from "h3";
import {
	createGmailPubSubVerificationToken,
	getGmailWebhookSecret,
	parseGmailPubSubEnvelope,
	syncGmailForWebhookNotification,
	timingSafeEqualText,
} from "#/server/gmail";
import { logger } from "#/server/logger";

export default defineEventHandler(async (event) => {
	const requestUrl = getRequestURL(event);
	const secret = getGmailWebhookSecret();

	if (!secret) {
		logger.error("gmail.webhook", {
			method: "POST",
			outcome: "misconfigured",
			path: "/api/webhooks/gmail",
			status_code: 500,
		});
		return new Response("Missing GMAIL_WEBHOOK_SECRET", { status: 500 });
	}

	const expectedToken = createGmailPubSubVerificationToken(secret);
	const providedToken = requestUrl.searchParams.get("token")?.trim() ?? "";

	if (!providedToken || !timingSafeEqualText(providedToken, expectedToken)) {
		logger.info("gmail.webhook", {
			method: "POST",
			outcome: "unauthorized",
			path: "/api/webhooks/gmail",
			status_code: 401,
		});
		return new Response("Unauthorized", { status: 401 });
	}

	try {
		const payload = parseGmailPubSubEnvelope(await readBody(event));
		await syncGmailForWebhookNotification({
			emailAddress: payload.emailAddress,
			historyId: payload.historyId,
		});

		logger.info("gmail.webhook", {
			email_address: payload.emailAddress,
			method: "POST",
			outcome: "success",
			path: "/api/webhooks/gmail",
			status_code: 204,
		});

		return new Response(null, { status: 204 });
	} catch (error) {
		logger.error("gmail.webhook", {
			error: {
				message: error instanceof Error ? error.message : "Unknown error",
				name: error instanceof Error ? error.name : "Error",
			},
			method: "POST",
			outcome: "error",
			path: "/api/webhooks/gmail",
			status_code: 500,
		});

		return new Response("Webhook processing failed", { status: 500 });
	}
});
