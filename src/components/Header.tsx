import { Link } from "@tanstack/react-router";
import NotificationBell from "#/components/NotificationBell";
import { authClient } from "#/lib/auth-client";
import BetterAuthHeader from "../integrations/better-auth/header-user.tsx";

export default function Header() {
	const { data: session, isPending } = authClient.useSession();
	const isAuthenticated = Boolean(session?.user);

	return (
		<header className="sticky top-0 z-50 border-b border-neutral-200 bg-white/95 px-4 py-3 backdrop-blur">
			<div className="flex items-center justify-between">
				<Link
					to="/"
					className="text-base font-semibold tracking-[0.16em] text-neutral-900 no-underline uppercase"
				>
					Yaro
				</Link>
				<div className="flex items-center gap-3">
					<NotificationBell
						isAuthenticated={isAuthenticated}
						isPending={isPending}
					/>
					<BetterAuthHeader
						isAuthenticated={isAuthenticated}
						isPending={isPending}
					/>
				</div>
			</div>
		</header>
	);
}
