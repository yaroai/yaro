import { createFileRoute } from "@tanstack/react-router";
import { ArrowUp } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { authClient } from "#/lib/auth-client";

const PRIORITIES_PROMPT = "Generate today's priorities";

type ChatMessage = {
	content: string;
	id: string;
	role: "assistant" | "user";
};

export const Route = createFileRoute("/home/")({
	component: HomeIndexPage,
});

function HomeIndexPage() {
	const { data: session } = authClient.useSession();
	const [draft, setDraft] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [isSending, setIsSending] = useState(false);
	const [messages, setMessages] = useState<ChatMessage[]>([]);
	const draftRef = useRef<HTMLTextAreaElement>(null);
	const focusDraftEndAfterPromptRef = useRef(false);
	const greeting = getGreetingForHour(new Date());
	const userLabel = getUserLabel(session?.user.name, session?.user.email);

	useEffect(() => {
		if (!focusDraftEndAfterPromptRef.current) {
			return;
		}

		focusDraftEndAfterPromptRef.current = false;
		const el = draftRef.current;
		if (!el) {
			return;
		}

		el.focus();
		el.setSelectionRange(draft.length, draft.length);
	}, [draft]);

	const sendMessage = async () => {
		const content = draft.trim();
		if (!content || isSending) {
			return;
		}

		const userMessage: ChatMessage = {
			content,
			id: crypto.randomUUID(),
			role: "user",
		};

		const nextMessages = [...messages, userMessage];

		setDraft("");
		setError(null);
		setIsSending(true);
		setMessages(nextMessages);

		try {
			const response = await fetch("/api/chat", {
				body: JSON.stringify({
					messages: nextMessages.map((message) => ({
						content: message.content,
						role: message.role,
					})),
				}),
				headers: {
					"content-type": "application/json",
				},
				method: "POST",
			});

			const payload = (await response.json()) as {
				error?: string;
				message?: string;
			};

			if (!response.ok || !payload.message) {
				throw new Error(payload.error ?? "Failed to send message.");
			}

			setMessages((current) => [
				...current,
				{
					content: payload.message,
					id: crypto.randomUUID(),
					role: "assistant",
				},
			]);
		} catch (sendError) {
			setMessages(messages);
			setDraft(content);
			setError(
				sendError instanceof Error
					? sendError.message
					: "Failed to send message.",
			);
		} finally {
			setIsSending(false);
		}
	};

	const showPrioritiesPill =
		messages.length === 0 && draft.trim() === "" && !isSending;

	return (
		<div className="mx-auto flex min-h-full w-full max-w-5xl">
			<div className="flex w-full flex-col">
				<h1 className="text-3xl font-semibold tracking-tight text-neutral-950 sm:text-[2.15rem]">
					{greeting}, {userLabel}.
				</h1>

				<div className="mt-8 flex flex-1 flex-col gap-6">
					<div className="rounded-[28px] border border-neutral-200 bg-white px-5 py-5 shadow-[0_18px_40px_rgba(15,23,42,0.05)]">
						{messages.length === 0 ? (
							<div className="flex min-h-52 items-center justify-center rounded-[22px] border border-dashed border-neutral-200 bg-neutral-50 px-6 text-center">
								<p className="max-w-md text-sm leading-7 text-neutral-500">
									Start the conversation below. Messages stay in this session
									and the assistant will reply in a standard chat thread.
								</p>
							</div>
						) : (
							<div className="space-y-4">
								{messages.map((message) => (
									<div
										key={message.id}
										className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
									>
										<div
											className={`max-w-[80%] rounded-[22px] px-4 py-3 text-sm leading-7 shadow-sm ${
												message.role === "user"
													? "bg-neutral-900 text-white"
													: "border border-neutral-200 bg-neutral-50 text-neutral-800"
											}`}
										>
											<p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.16em] opacity-60">
												{message.role === "user" ? "You" : "Assistant"}
											</p>
											<p className="whitespace-pre-wrap">{message.content}</p>
										</div>
									</div>
								))}

								{isSending ? (
									<div className="flex justify-start">
										<div className="rounded-[22px] border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm text-neutral-500">
											Assistant is thinking…
										</div>
									</div>
								) : null}
							</div>
						)}
					</div>

					<form
						onSubmit={(event) => {
							event.preventDefault();
							void sendMessage();
						}}
					>
						<div className="overflow-hidden rounded-[24px] border border-neutral-200 bg-white shadow-[0_18px_40px_rgba(15,23,42,0.06)]">
							<div className="relative min-h-36">
								{showPrioritiesPill ? (
									<div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-gradient-to-b from-white/85 via-white/70 to-white/85 px-6 py-8 backdrop-blur-[2px]">
										<button
											type="button"
											onClick={() => {
												setError(null);
												focusDraftEndAfterPromptRef.current = true;
												setDraft(PRIORITIES_PROMPT);
											}}
											className="pointer-events-auto rounded-full border border-neutral-200/90 bg-white px-5 py-2.5 text-sm font-medium text-neutral-800 shadow-[0_8px_24px_rgba(15,23,42,0.08)] transition hover:border-neutral-300 hover:shadow-[0_12px_28px_rgba(15,23,42,0.1)] active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50"
										>
											{PRIORITIES_PROMPT}
										</button>
									</div>
								) : null}
								<textarea
									ref={draftRef}
									value={draft}
									onChange={(event) => {
										setDraft(event.target.value);
									}}
									onKeyDown={(event) => {
										if (event.key === "Enter" && !event.shiftKey) {
											event.preventDefault();
											void sendMessage();
										}
									}}
									rows={5}
									className="min-h-36 w-full resize-none bg-neutral-50/40 px-5 py-4 text-base leading-7 text-neutral-900 outline-none transition-colors placeholder:text-neutral-400 focus:bg-white"
									placeholder={
										showPrioritiesPill ? "" : "Ask anything..."
									}
								/>
							</div>

							<div className="flex items-center justify-between gap-3 border-t border-neutral-200 bg-white px-4 py-3">
								{error ? (
									<p className="text-sm text-red-600">{error}</p>
								) : (
									<span className="text-sm font-medium text-neutral-500">
										Press Enter to send
									</span>
								)}
								<button
									type="submit"
									disabled={draft.trim().length === 0 || isSending}
									aria-label="Send message"
									className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-neutral-900 text-white transition hover:bg-neutral-700 disabled:cursor-not-allowed disabled:bg-neutral-200 disabled:text-neutral-400"
								>
									<ArrowUp className="h-4 w-4" />
								</button>
							</div>
						</div>
					</form>
				</div>
			</div>
		</div>
	);
}

function getGreetingForHour(now: Date) {
	const hour = now.getHours();

	if (hour < 12) {
		return "Good morning";
	}

	if (hour < 18) {
		return "Good afternoon";
	}

	return "Good evening";
}

function getUserLabel(name?: string | null, email?: string | null) {
	const trimmedName = name?.trim();

	if (trimmedName) {
		return trimmedName.split(/\s+/)[0] ?? trimmedName;
	}

	return email?.trim() || "there";
}
