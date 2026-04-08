import { z } from "zod";

const nullableString = z.string().nullable();

export const sendblueMessageWebhookSchema = z
	.object({
		accountEmail: z.string(),
		content: z.string(),
		date_sent: z.string().datetime({ offset: true }),
		date_updated: z.string().datetime({ offset: true }),
		error_code: z.number().nullable().optional(),
		error_detail: nullableString.optional(),
		error_message: nullableString.optional(),
		error_reason: nullableString.optional(),
		from_number: z.string(),
		group_display_name: nullableString.optional(),
		group_id: z.string().nullable().optional(),
		is_outbound: z.boolean(),
		media_url: z.string().nullable().optional(),
		message_handle: z.string().min(1),
		message_type: z.string().nullable().optional(),
		number: z.string(),
		opted_out: z.boolean().optional().default(false),
		participants: z.array(z.string()).optional().default([]),
		plan: z.string().nullable().optional(),
		send_style: z.string().nullable().optional(),
		sendblue_number: z.string().nullable().optional(),
		service: z.string().nullable().optional(),
		status: z.string(),
		to_number: z.string(),
		was_downgraded: z.boolean().nullable().optional(),
	})
	.passthrough();

export const sendblueInboundWebhookSchema = sendblueMessageWebhookSchema.refine(
	(payload) => payload.is_outbound === false,
	{
		message: "Expected an inbound Sendblue message webhook",
		path: ["is_outbound"],
	},
);

export type SendblueInboundWebhookPayload = z.infer<
	typeof sendblueInboundWebhookSchema
>;

export type InboundMessageRecord = {
	content: string;
	customerNumber: string;
	dateSent: string;
	dateUpdated: string;
	fromNumber: string;
	groupDisplayName: string | null;
	groupId: string | null;
	isOutbound: false;
	mediaUrl: string | null;
	messageHandle: string;
	messageType: string | null;
	optedOut: boolean;
	participants: string[];
	plan: string | null;
	rawPayload: SendblueInboundWebhookPayload;
	sendStyle: string | null;
	sendblueNumber: string | null;
	service: string | null;
	status: string;
	toNumber: string;
	wasDowngraded: boolean | null;
};

export type InboundMessage = InboundMessageRecord & {
	id: number;
	receivedAt: string;
};

export function normalizeSendblueInboundMessage(
	payload: SendblueInboundWebhookPayload,
): InboundMessageRecord {
	return {
		content: payload.content,
		customerNumber: payload.number,
		dateSent: new Date(payload.date_sent).toISOString(),
		dateUpdated: new Date(payload.date_updated).toISOString(),
		fromNumber: payload.from_number,
		groupDisplayName: payload.group_display_name ?? null,
		groupId: payload.group_id ?? null,
		isOutbound: false,
		mediaUrl: payload.media_url?.trim() ? payload.media_url : null,
		messageHandle: payload.message_handle,
		messageType: payload.message_type ?? null,
		optedOut: payload.opted_out,
		participants: payload.participants,
		plan: payload.plan ?? null,
		rawPayload: payload,
		sendStyle: payload.send_style ?? null,
		sendblueNumber: payload.sendblue_number ?? payload.to_number,
		service: payload.service ?? null,
		status: payload.status,
		toNumber: payload.to_number,
		wasDowngraded: payload.was_downgraded ?? null,
	};
}
