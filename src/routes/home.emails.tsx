import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { RefreshCcw } from "lucide-react";
import {
	gmailStatusQueryKey,
	gmailStatusQueryOptions,
	runGmailSync,
	startGmailConnect,
} from "#/lib/gmail";

export const Route = createFileRoute("/home/emails")({
	loader: ({ context }) =>
		context.queryClient.ensureQueryData(gmailStatusQueryOptions()),
	component: EmailsPage,
});

function EmailsPage() {
	const queryClient = useQueryClient();
	const { data, error, isFetching } = useQuery(gmailStatusQueryOptions());
	const connectMutation = useMutation({
		mutationFn: () => startGmailConnect(),
		onSuccess: (result) => {
			window.location.assign(result.url);
		},
	});
	const syncMutation = useMutation({
		mutationFn: () => runGmailSync(),
		onSuccess: async () => {
			await queryClient.invalidateQueries({
				queryKey: gmailStatusQueryKey,
			});
		},
	});
	const isWorking = connectMutation.isPending || syncMutation.isPending;
	const statusLabel = getStatusLabel(data?.lastSyncStatus ?? "disconnected");

	return (
		<div className="space-y-6">
			<section className="rounded-[28px] border border-neutral-200 bg-white p-6 sm:p-8">
				<p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-neutral-500">
					Emails
				</p>
				<h2 className="mt-3 text-3xl font-semibold tracking-tight text-neutral-950">
					Keep the inbox clean without losing context.
				</h2>
				<p className="mt-3 max-w-2xl text-sm leading-7 text-neutral-600 sm:text-base">
					This workspace now supports a dedicated Gmail connector, a manual sync
					pass, and optional Pub/Sub webhooks for push updates. The data below
					is pulled from the synced Gmail cache instead of placeholder mock
					rows.
				</p>
			</section>

			<section className="grid gap-4 md:grid-cols-3">
				<MetricCard
					label="Connection"
					value={
						data?.connected
							? "Linked"
							: data?.configured
								? "Ready"
								: "Missing config"
					}
					helper={
						data?.googleEmail ??
						(data?.configured
							? "Connect Gmail to start syncing."
							: "Add Google OAuth credentials first.")
					}
				/>
				<MetricCard
					label="Last sync"
					value={data?.lastSyncedAt ? formatDate(data.lastSyncedAt) : "Not yet"}
					helper={statusLabel}
				/>
				<MetricCard
					label="Messages"
					value={String(data?.messageCount ?? 0)}
					helper={
						data?.autoSyncEnabled
							? `Auto-sync until ${formatDate(data.lastWatchExpiresAt)}`
							: data?.autoSyncConfigured
								? "Manual sync works now; auto-sync starts after watch renewal."
								: "Manual sync only until Pub/Sub is configured."
					}
				/>
			</section>

			<section className="rounded-[28px] border border-neutral-200 bg-white p-6">
				<div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
					<div>
						<h3 className="text-lg font-semibold text-neutral-950">
							Gmail sync
						</h3>
						<p className="mt-2 max-w-2xl text-sm leading-7 text-neutral-500">
							Connect a Gmail account once, then run a sync to pull recent
							messages into Yaro. If Google Pub/Sub is configured, Gmail push
							notifications can keep this cache warm between manual syncs.
						</p>
						{data?.lastSyncError ? (
							<div className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
								{data.lastSyncError}
							</div>
						) : null}
						{error instanceof Error ? (
							<div className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
								{error.message}
							</div>
						) : null}
					</div>
					<div className="flex flex-wrap items-center gap-3">
						<button
							type="button"
							onClick={() => {
								connectMutation.reset();
								void connectMutation.mutateAsync();
							}}
							disabled={!data?.configured || isWorking}
							className="inline-flex items-center justify-center rounded-2xl border border-neutral-300 px-4 py-2.5 text-sm font-semibold text-neutral-900 transition hover:border-neutral-500 hover:bg-neutral-50 disabled:cursor-not-allowed disabled:border-neutral-200 disabled:bg-neutral-100 disabled:text-neutral-400"
						>
							{data?.connected ? "Reconnect Gmail" : "Connect Gmail"}
						</button>
						<button
							type="button"
							onClick={() => {
								syncMutation.reset();
								void syncMutation.mutateAsync();
							}}
							disabled={!data?.connected || isWorking}
							className="inline-flex items-center justify-center gap-2 rounded-2xl bg-neutral-950 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:bg-neutral-200 disabled:text-neutral-500"
						>
							<RefreshCcw
								className={`h-4 w-4 ${syncMutation.isPending ? "animate-spin" : ""}`}
							/>
							{syncMutation.isPending ? "Syncing…" : "Sync now"}
						</button>
					</div>
				</div>

				{!data?.configured ? (
					<EmptyState
						title="Google OAuth is not configured."
						description="Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET, then restart the app. The redirect URI this app expects is /api/auth/oauth2/callback/google_gmail_connector."
					/>
				) : !data.connected ? (
					<EmptyState
						title="No Gmail account connected yet."
						description="Use the Connect Gmail button above to link a mailbox to this workspace."
					/>
				) : data.messages.length === 0 ? (
					<EmptyState
						title={
							isFetching
								? "Loading Gmail messages…"
								: "No synced Gmail messages yet."
						}
						description="Run the first sync to pull in recent messages from Gmail."
					/>
				) : (
					<div className="mt-5 space-y-3">
						{data.messages.map((message) => (
							<article
								key={message.gmailMessageId}
								className="rounded-2xl border border-neutral-200 px-4 py-4"
							>
								<div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
									<div className="min-w-0">
										<p className="text-sm font-semibold text-neutral-950">
											{message.subject || "Untitled message"}
										</p>
										<p className="mt-1 text-sm text-neutral-500">
											{message.fromName ||
												message.fromEmail ||
												"Unknown sender"}
										</p>
										<p className="mt-3 line-clamp-3 whitespace-pre-wrap text-sm leading-6 text-neutral-700">
											{message.bodyText ||
												message.snippet ||
												"No preview available."}
										</p>
									</div>
									<div className="shrink-0 text-right">
										<p className="text-sm font-medium text-neutral-900">
											{message.receivedAt
												? formatDate(message.receivedAt)
												: "Unknown date"}
										</p>
										<p className="mt-1 text-xs text-neutral-500">
											Synced {formatRelativeTime(message.syncedAt)}
										</p>
									</div>
								</div>
							</article>
						))}
					</div>
				)}
			</section>
		</div>
	);
}

function MetricCard(props: { helper: string; label: string; value: string }) {
	return (
		<div className="rounded-[24px] border border-neutral-200 bg-neutral-950 p-5 text-white">
			<p className="text-sm text-neutral-400">{props.label}</p>
			<p className="mt-4 text-3xl font-semibold tracking-tight">
				{props.value}
			</p>
			<p className="mt-3 text-sm leading-6 text-neutral-300">{props.helper}</p>
		</div>
	);
}

function EmptyState(props: { description: string; title: string }) {
	return (
		<div className="mt-5 rounded-2xl border border-dashed border-neutral-300 bg-neutral-50 px-5 py-10 text-center">
			<p className="text-sm font-medium text-neutral-900">{props.title}</p>
			<p className="mt-2 text-sm leading-6 text-neutral-500">
				{props.description}
			</p>
		</div>
	);
}

function getStatusLabel(status: string) {
	switch (status) {
		case "connected":
			return "Sync healthy";
		case "syncing":
			return "Sync in progress";
		case "error":
			return "Needs attention";
		case "never_synced":
			return "Ready for first sync";
		default:
			return "Disconnected";
	}
}

function formatDate(value: string | null) {
	if (!value) {
		return "Not available";
	}

	return new Intl.DateTimeFormat("en-US", {
		dateStyle: "medium",
		timeStyle: "short",
	}).format(new Date(value));
}

function formatRelativeTime(value: string) {
	const now = Date.now();
	const target = new Date(value).getTime();
	const diffMinutes = Math.max(1, Math.round((target - now) / 60_000));
	const formatter = new Intl.RelativeTimeFormat("en-US", {
		numeric: "auto",
	});

	if (Math.abs(diffMinutes) < 60) {
		return formatter.format(diffMinutes, "minute");
	}

	const diffHours = Math.round(diffMinutes / 60);
	if (Math.abs(diffHours) < 24) {
		return formatter.format(diffHours, "hour");
	}

	const diffDays = Math.round(diffHours / 24);
	return formatter.format(diffDays, "day");
}
