import { describe, expect, it } from "vitest";
import { __testUtils } from "#/server/gmail";

describe("gmail helpers", () => {
	it("uses the newest 50 messages for the default sync window", () => {
		expect(__testUtils.DEFAULT_GMAIL_MESSAGE_LIMIT).toBe(50);
	});

	it("parses Gmail Pub/Sub envelopes", () => {
		const body = {
			message: {
				data: Buffer.from(
					JSON.stringify({
						emailAddress: "person@example.com",
						historyId: "12345",
					}),
				).toString("base64"),
				messageId: "message-1",
			},
			subscription: "projects/test/subscriptions/gmail",
		};

		expect(__testUtils.parseGmailPubSubEnvelope(body)).toEqual({
			emailAddress: "person@example.com",
			historyId: "12345",
			messageId: "message-1",
			subscription: "projects/test/subscriptions/gmail",
		});
	});

	it("extracts text/plain bodies from Gmail messages", () => {
		const parsed = __testUtils.parseGmailMessage({
			id: "gmail-message-1",
			threadId: "gmail-thread-1",
			historyId: "98765",
			internalDate: "1712577600000",
			labelIds: ["INBOX", "UNREAD"],
			snippet: "Preview text",
			payload: {
				headers: [
					{
						name: "Subject",
						value: "Hello there",
					},
					{
						name: "From",
						value: "Jordan Example <jordan@example.com>",
					},
					{
						name: "To",
						value: "team@example.com",
					},
				],
				mimeType: "multipart/alternative",
				parts: [
					{
						mimeType: "text/plain",
						body: {
							data: Buffer.from("First line\nSecond line").toString(
								"base64url",
							),
						},
					},
				],
			},
		});

		expect(parsed.subject).toBe("Hello there");
		expect(parsed.fromEmail).toBe("jordan@example.com");
		expect(parsed.fromName).toBe("Jordan Example");
		expect(parsed.toEmails).toEqual(["team@example.com"]);
		expect(parsed.bodyText).toBe("First line\nSecond line");
		expect(parsed.labelIds).toEqual(["INBOX", "UNREAD"]);
	});
});
