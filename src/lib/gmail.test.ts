import { afterEach, describe, expect, it, vi } from "vitest";
import {
	type GmailSyncOverview,
	optimisticGmailSyncOverview,
	runGmailSync,
	shouldStartOnboardingGmailSync,
} from "#/lib/gmail";

function createOverview(
	overrides: Partial<GmailSyncOverview> = {},
): GmailSyncOverview {
	return {
		autoSyncConfigured: false,
		autoSyncEnabled: false,
		configured: true,
		connected: true,
		googleEmail: "person@example.com",
		lastHistoryId: null,
		lastSyncError: null,
		lastSyncStatus: "never_synced",
		lastSyncedAt: null,
		lastWatchExpiresAt: null,
		messageCount: 0,
		messages: [],
		scopes: [],
		...overrides,
	};
}

afterEach(() => {
	vi.restoreAllMocks();
	vi.unstubAllGlobals();
});

describe("gmail client helpers", () => {
	it("starts the onboarding sync only for a connected mailbox that has never been synced", () => {
		expect(shouldStartOnboardingGmailSync(createOverview())).toBe(true);
		expect(
			shouldStartOnboardingGmailSync(
				createOverview({
					lastSyncStatus: "connected",
				}),
			),
		).toBe(false);
		expect(
			shouldStartOnboardingGmailSync(
				createOverview({
					messageCount: 3,
				}),
			),
		).toBe(false);
		expect(
			shouldStartOnboardingGmailSync(
				createOverview({
					connected: false,
					lastSyncStatus: "disconnected",
				}),
			),
		).toBe(false);
	});

	it("optimistically marks the cached Gmail overview as syncing", () => {
		expect(
			optimisticGmailSyncOverview(
				createOverview({
					lastSyncError: "Old failure",
				}),
			),
		).toMatchObject({
			lastSyncError: null,
			lastSyncStatus: "syncing",
		});
	});

	it("sends the onboarding sync reason to the API", async () => {
		const fetchMock = vi.fn().mockResolvedValue(
			new Response(
				JSON.stringify({
					deletedCount: 0,
					googleEmail: "person@example.com",
					lastHistoryId: null,
					lastSyncedAt: "2026-04-12T00:00:00.000Z",
					lastWatchExpiresAt: null,
					syncedCount: 50,
				}),
				{
					headers: {
						"content-type": "application/json",
					},
					status: 200,
				},
			),
		);
		vi.stubGlobal("fetch", fetchMock);

		await runGmailSync({
			keepalive: true,
			reason: "onboarding",
		});

		expect(fetchMock).toHaveBeenCalledWith(
			"/api/gmail/sync",
			expect.objectContaining({
				body: JSON.stringify({
					reason: "onboarding",
				}),
				credentials: "same-origin",
				headers: {
					accept: "application/json",
					"content-type": "application/json",
				},
				keepalive: true,
				method: "POST",
			}),
		);
	});
});
