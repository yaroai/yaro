import { queryOptions } from "@tanstack/react-query";
import type { InboundMessage } from "#/lib/sendblue";

type InboundMessagesResponse = {
	messages: InboundMessage[];
};

export const inboundMessagesQueryKey = [
	"sendblue",
	"inbound-messages",
] as const;

export const inboundMessagesQueryOptions = () =>
	queryOptions({
		queryKey: inboundMessagesQueryKey,
		queryFn: async ({ signal }) => {
			const response = await fetch("/api/messages", {
				credentials: "same-origin",
				headers: {
					accept: "application/json",
				},
				signal,
			});

			if (!response.ok) {
				throw new Error("Failed to load inbound messages");
			}

			const payload = (await response.json()) as InboundMessagesResponse;
			return payload.messages;
		},
		refetchInterval: 15_000,
		staleTime: 10_000,
	});
