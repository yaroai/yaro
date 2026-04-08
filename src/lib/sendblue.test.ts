import { describe, expect, it } from "vitest";
import {
	normalizeSendblueInboundMessage,
	sendblueInboundWebhookSchema,
} from "#/lib/sendblue";

const inboundPayload = {
	accountEmail: "team@example.com",
	content: "Hello from Sendblue",
	date_sent: "2026-04-08T12:00:00.000Z",
	date_updated: "2026-04-08T12:00:01.000Z",
	error_code: null,
	error_detail: null,
	error_message: null,
	error_reason: null,
	from_number: "+15551234567",
	group_display_name: null,
	group_id: "",
	is_outbound: false,
	media_url: "",
	message_handle: "99DCC379-DD76-4712-BA65-11EFB33B8CD6",
	message_type: "message",
	number: "+15551234567",
	opted_out: false,
	participants: ["+15551234567", "+15559876543"],
	plan: "dedicated",
	send_style: "",
	sendblue_number: "+15559876543",
	service: "SMS",
	status: "RECEIVED",
	to_number: "+15559876543",
	was_downgraded: null,
};

describe("sendblue inbound webhook schema", () => {
	it("accepts documented inbound payloads", () => {
		const result = sendblueInboundWebhookSchema.parse(inboundPayload);

		expect(result.message_handle).toBe(inboundPayload.message_handle);
	});

	it("normalizes blank media urls to null", () => {
		const normalized = normalizeSendblueInboundMessage(
			sendblueInboundWebhookSchema.parse(inboundPayload),
		);

		expect(normalized.mediaUrl).toBeNull();
		expect(normalized.sendblueNumber).toBe(inboundPayload.sendblue_number);
	});
});
