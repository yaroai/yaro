import { useSyncExternalStore } from "react";

export type NotificationKind =
	| "activity"
	| "contact"
	| "email"
	| "message"
	| "reminder"
	| "system";

export interface AppNotification {
	id: string;
	title: string;
	body: string;
	kind: NotificationKind;
	createdAt: string;
	readAt: string | null;
	href?: string;
}

export interface NotificationSnapshot {
	notifications: readonly AppNotification[];
	unreadCount: number;
}

function sortNotifications(
	notifications: readonly AppNotification[],
): AppNotification[] {
	return [...notifications].sort(
		(left, right) =>
			Date.parse(right.createdAt || "") - Date.parse(left.createdAt || ""),
	);
}

function createSnapshot(
	notifications: readonly AppNotification[],
): NotificationSnapshot {
	return {
		notifications,
		unreadCount: notifications.reduce(
			(total, notification) => total + (notification.readAt === null ? 1 : 0),
			0,
		),
	};
}

export function createNotificationStore(
	initialNotifications: readonly AppNotification[] = [],
) {
	const listeners = new Set<() => void>();
	let notifications = sortNotifications(initialNotifications);
	let snapshot = createSnapshot(notifications);

	const commit = (nextNotifications: readonly AppNotification[]) => {
		notifications = sortNotifications(nextNotifications);
		snapshot = createSnapshot(notifications);

		for (const listener of listeners) {
			listener();
		}
	};

	return {
		subscribe(listener: () => void) {
			listeners.add(listener);

			return () => {
				listeners.delete(listener);
			};
		},
		getSnapshot() {
			return snapshot;
		},
		replaceNotifications(nextNotifications: readonly AppNotification[]) {
			commit(nextNotifications);
		},
		upsertNotification(nextNotification: AppNotification) {
			const existingNotificationIndex = notifications.findIndex(
				(notification) => notification.id === nextNotification.id,
			);

			if (existingNotificationIndex === -1) {
				commit([...notifications, nextNotification]);
				return;
			}

			const nextNotifications = [...notifications];
			nextNotifications[existingNotificationIndex] = {
				...notifications[existingNotificationIndex],
				...nextNotification,
			};
			commit(nextNotifications);
		},
		markNotificationRead(
			notificationId: string,
			readAt = new Date().toISOString(),
		) {
			commit(
				notifications.map((notification) =>
					notification.id === notificationId
						? {
								...notification,
								readAt,
							}
						: notification,
				),
			);
		},
		markAllRead(readAt = new Date().toISOString()) {
			commit(
				notifications.map((notification) =>
					notification.readAt === null
						? {
								...notification,
								readAt,
							}
						: notification,
				),
			);
		},
		clear() {
			commit([]);
		},
	};
}

// Notifications are local-only for now; this store is the bridge for future API,
// webhook, or real-time sources to push user-visible activity into the header.
export const notificationStore = createNotificationStore();

export function useNotifications() {
	return useSyncExternalStore(
		notificationStore.subscribe,
		notificationStore.getSnapshot,
		notificationStore.getSnapshot,
	);
}

export function formatNotificationCount(unreadCount: number) {
	if (unreadCount > 99) {
		return "99+";
	}

	return String(unreadCount);
}
