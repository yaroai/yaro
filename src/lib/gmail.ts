import { queryOptions } from "@tanstack/react-query";
import { GMAIL_PROVIDER_ID } from "#/lib/gmail-oauth";

export type GmailSyncStatus =
	| "connected"
	| "disconnected"
	| "error"
	| "never_synced"
	| "syncing";

export type GmailMessage = {
	bodyText: string | null;
	fromEmail: string | null;
	fromName: string | null;
	gmailMessageId: string;
	gmailThreadId: string;
	id: number;
	labelIds: string[];
	receivedAt: string | null;
	snippet: string | null;
	subject: string | null;
	syncedAt: string;
	toEmails: string[];
};

export type GmailSyncOverview = {
	autoSyncConfigured: boolean;
	autoSyncEnabled: boolean;
	configured: boolean;
	connected: boolean;
	googleEmail: string | null;
	lastHistoryId: string | null;
	lastSyncError: string | null;
	lastSyncStatus: GmailSyncStatus;
	lastSyncedAt: string | null;
	lastWatchExpiresAt: string | null;
	messageCount: number;
	messages: GmailMessage[];
	scopes: string[];
};

export type RunGmailSyncOptions = {
	keepalive?: boolean;
	reason?: "manual" | "onboarding";
};

type GmailConnectResponse = {
	redirect: boolean;
	url: string;
};

type StartGmailConnectOptions = {
	callbackURL?: string;
	errorCallbackURL?: string;
};

export const gmailStatusQueryKey = ["gmail", "status"] as const;

export const gmailStatusQueryOptions = () =>
	queryOptions({
		queryKey: gmailStatusQueryKey,
		queryFn: async ({ signal }) => {
			const response = await fetch("/api/gmail/status", {
				credentials: "same-origin",
				headers: {
					accept: "application/json",
				},
				signal,
			});

			if (!response.ok) {
				throw new Error("Failed to load Gmail sync status.");
			}

			return (await response.json()) as GmailSyncOverview;
		},
		staleTime: 15_000,
	});

export async function startGmailConnect(
	options: StartGmailConnectOptions = {},
) {
	const response = await fetch("/api/gmail/connect", {
		method: "POST",
		headers: {
			accept: "application/json",
			"content-type": "application/json",
		},
		credentials: "same-origin",
		body: JSON.stringify(options),
	});

	if (!response.ok) {
		const payload = await safeReadError(response);
		throw new Error(payload ?? "Failed to start Gmail connection.");
	}

	return (await response.json()) as GmailConnectResponse;
}

export async function disconnectGmail() {
	const response = await fetch("/api/auth/unlink-account", {
		method: "POST",
		headers: {
			accept: "application/json",
			"content-type": "application/json",
		},
		credentials: "same-origin",
		body: JSON.stringify({
			providerId: GMAIL_PROVIDER_ID,
		}),
	});

	if (!response.ok) {
		const payload = await safeReadError(response);
		throw new Error(payload ?? "Failed to disconnect Gmail.");
	}

	return (await response.json()) as {
		status: boolean;
	};
}

export function shouldStartOnboardingGmailSync(
	overview: GmailSyncOverview | null | undefined,
) {
	return Boolean(
		overview?.connected &&
			overview.lastSyncStatus === "never_synced" &&
			overview.messageCount === 0,
	);
}

export function optimisticGmailSyncOverview(
	overview: GmailSyncOverview,
): GmailSyncOverview {
	return {
		...overview,
		lastSyncError: null,
		lastSyncStatus: "syncing",
	};
}

export async function runGmailSync(options: RunGmailSyncOptions = {}) {
	const response = await fetch("/api/gmail/sync", {
		method: "POST",
		headers: {
			accept: "application/json",
			"content-type": "application/json",
		},
		credentials: "same-origin",
		body: JSON.stringify({
			reason: options.reason ?? "manual",
		}),
		keepalive: options.keepalive,
	});

	if (!response.ok) {
		const payload = await safeReadError(response);
		throw new Error(payload ?? "Failed to sync Gmail.");
	}

	return (await response.json()) as {
		deletedCount: number;
		googleEmail: string | null;
		lastHistoryId: string | null;
		lastSyncedAt: string;
		lastWatchExpiresAt: string | null;
		syncedCount: number;
	};
}

async function safeReadError(response: Response) {
	try {
		const payload = (await response.json()) as {
			message?: string;
			statusMessage?: string;
		};

		return payload.message ?? payload.statusMessage ?? null;
	} catch {
		return null;
	}
}
