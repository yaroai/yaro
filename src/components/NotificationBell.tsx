import { Bell } from "lucide-react";
import { useState } from "react";
import { formatNotificationCount, useNotifications } from "#/lib/notifications";
import { cn } from "#/lib/utils";

type NotificationBellProps = {
	isAuthenticated: boolean;
	isPending: boolean;
};

export default function NotificationBell({
	isAuthenticated,
	isPending,
}: NotificationBellProps) {
	const [isOpen, setIsOpen] = useState(false);
	const { notifications, unreadCount } = useNotifications();

	if (isPending) {
		return (
			<div className="h-9 w-9 animate-pulse rounded-full bg-neutral-100" />
		);
	}

	if (!isAuthenticated) {
		return null;
	}

	const unreadLabel =
		unreadCount === 1
			? "1 unread notification"
			: `${unreadCount} unread notifications`;

	return (
		<div className="relative">
			<button
				type="button"
				aria-controls="notifications-panel"
				aria-expanded={isOpen}
				aria-haspopup="dialog"
				aria-label={`Notifications, ${unreadLabel}`}
				onClick={() => {
					setIsOpen((open) => !open);
				}}
				className={cn(
					"relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-700 shadow-sm",
					isOpen
						? "border-neutral-300 bg-neutral-100 text-neutral-900"
						: "hover:border-neutral-300 hover:bg-neutral-100 hover:text-neutral-900",
				)}
			>
				<Bell className="size-4.5" strokeWidth={2.1} aria-hidden />
				{unreadCount > 0 ? (
					<span className="absolute -top-1.5 -right-1.5 inline-flex min-w-5 items-center justify-center rounded-full bg-red-600 px-1.5 py-0.5 text-[0.625rem] font-bold leading-none text-white shadow-sm">
						{formatNotificationCount(unreadCount)}
					</span>
				) : null}
			</button>

			{isOpen ? (
				<div
					id="notifications-panel"
					role="dialog"
					aria-label="Notifications"
					className="absolute top-[calc(100%+0.75rem)] right-0 z-50 w-[min(24rem,calc(100vw-1.5rem))] overflow-hidden rounded-[1.5rem] border border-neutral-200 bg-white shadow-[0_28px_70px_rgba(0,0,0,0.14)]"
				>
					<div className="border-b border-neutral-200 px-4 py-3">
						<p className="text-sm font-semibold text-neutral-950">
							Notifications
						</p>
						<p className="text-xs text-neutral-500">{unreadLabel}</p>
					</div>

					<div className="max-h-[24rem] overflow-y-auto p-4">
						{notifications.length > 0 ? (
							<ul className="space-y-3">
								{notifications.map((notification) => (
									<li
										key={notification.id}
										className="rounded-2xl border border-neutral-200 bg-neutral-50 px-3 py-3"
									>
										<div className="flex items-start justify-between gap-3">
											<div className="space-y-1">
												<p className="text-sm font-semibold text-neutral-950">
													{notification.title}
												</p>
												<p className="text-sm leading-5 text-neutral-600">
													{notification.body}
												</p>
											</div>
											{notification.readAt === null ? (
												<span
													className="mt-1 inline-flex h-2.5 w-2.5 shrink-0 rounded-full bg-red-500"
													aria-hidden
												/>
											) : null}
										</div>
									</li>
								))}
							</ul>
						) : (
							<div className="rounded-[1.25rem] border border-dashed border-neutral-200 bg-neutral-50 px-4 py-5">
								<p className="text-sm font-semibold text-neutral-950">
									No notifications yet
								</p>
								<p className="mt-1 text-sm leading-5 text-neutral-600">
									The bell, unread badge, and notification tray are in place.
									Once we define what should generate alerts, they can plug into
									this surface without reworking the header.
								</p>
							</div>
						)}
					</div>
				</div>
			) : null}
		</div>
	);
}
