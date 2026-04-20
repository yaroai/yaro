import { describe, expect, it } from "vitest";
import {
	createNotificationStore,
	formatNotificationCount,
} from "#/lib/notifications";

describe("notification store", () => {
	it("keeps the snapshot stable until the store changes", () => {
		const store = createNotificationStore();

		expect(store.getSnapshot()).toBe(store.getSnapshot());

		store.upsertNotification({
			body: "A lead needs a follow-up.",
			createdAt: "2026-04-12T16:00:00.000Z",
			id: "lead-1",
			kind: "activity",
			readAt: null,
			title: "Follow-up reminder",
		});

		expect(store.getSnapshot()).toBe(store.getSnapshot());
	});

	it("sorts notifications newest-first and derives unread count", () => {
		const store = createNotificationStore([
			{
				body: "Newest",
				createdAt: "2026-04-12T18:00:00.000Z",
				id: "newest",
				kind: "system",
				readAt: null,
				title: "Newest",
			},
			{
				body: "Oldest",
				createdAt: "2026-04-12T15:00:00.000Z",
				id: "oldest",
				kind: "system",
				readAt: "2026-04-12T15:05:00.000Z",
				title: "Oldest",
			},
		]);

		expect(store.getSnapshot()).toMatchObject({
			unreadCount: 1,
		});
		expect(
			store.getSnapshot().notifications.map((notification) => notification.id),
		).toEqual(["newest", "oldest"]);
	});

	it("marks every unread notification as read", () => {
		const store = createNotificationStore([
			{
				body: "One",
				createdAt: "2026-04-12T15:00:00.000Z",
				id: "one",
				kind: "message",
				readAt: null,
				title: "One",
			},
			{
				body: "Two",
				createdAt: "2026-04-12T16:00:00.000Z",
				id: "two",
				kind: "message",
				readAt: null,
				title: "Two",
			},
		]);

		store.markAllRead("2026-04-12T20:00:00.000Z");

		expect(store.getSnapshot()).toMatchObject({
			unreadCount: 0,
		});
		expect(
			store
				.getSnapshot()
				.notifications.every(
					(notification) => notification.readAt === "2026-04-12T20:00:00.000Z",
				),
		).toBe(true);
	});
});

describe("formatNotificationCount", () => {
	it("caps large badge values", () => {
		expect(formatNotificationCount(7)).toBe("7");
		expect(formatNotificationCount(120)).toBe("99+");
	});
});
