import { useLiveQuery } from "@tanstack/react-db";
import { useEffect } from "react";
import { type Message, messagesCollection } from "#/db-collections";

function useStreamConnection(
	url: string,
	collection: typeof messagesCollection,
) {
	useEffect(() => {
		const controller = new AbortController();
		let isActive = true;

		const fetchData = async () => {
			try {
				const response = await fetch(url, { signal: controller.signal });
				if (!response.ok) {
					throw new Error(
						`Failed to connect to chat stream: ${response.status}`,
					);
				}

				const reader = response.body?.getReader();
				if (!reader) {
					return;
				}

				const decoder = new TextDecoder();
				while (isActive) {
					const { done, value } = await reader.read();
					if (done || !value) break;

					for (const chunk of decoder
						.decode(value, { stream: true })
						.split("\n")
						.filter((chunk) => chunk.length > 0)) {
						if (!isActive) {
							return;
						}

						collection.insert(JSON.parse(chunk));
					}
				}
			} catch (error) {
				if (error instanceof Error && error.name === "AbortError") {
					return;
				}

				console.error("Failed to stream chat data", error);
			}
		};

		void fetchData();

		return () => {
			isActive = false;
			controller.abort();
		};
	}, [collection, url]);
}

export function useChat() {
	useStreamConnection("/demo/db-chat-api", messagesCollection);

	const sendMessage = (message: string, user: string) => {
		fetch("/demo/db-chat-api", {
			method: "POST",
			body: JSON.stringify({ text: message.trim(), user: user.trim() }),
		});
	};

	return { sendMessage };
}

export function useMessages() {
	const { data: messages } = useLiveQuery((q) =>
		q.from({ message: messagesCollection }).select(({ message }) => ({
			...message,
		})),
	);

	return messages as Message[];
}
