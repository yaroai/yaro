import {
	createFileRoute,
	Link,
	Navigate,
	Outlet,
	useRouterState,
} from "@tanstack/react-router";
import { Home, Mail, MessageSquare, Users } from "lucide-react";
import { authClient } from "#/lib/auth-client";
import {
	type HomeTabVisualState,
	getHomeTabVisualState,
	normalizeRoutePathname,
} from "#/lib/home-tab-state";

const appTabs = [
	{ label: "Home", to: "/home", icon: Home },
	{ label: "Contacts", to: "/home/contacts", icon: Users },
	{ label: "Emails", to: "/home/emails", icon: Mail },
	{ label: "Messages", to: "/home/messages", icon: MessageSquare },
] as const;

const profileNavItem = {
	label: "Profile",
	to: "/home/profile",
} as const;

export const Route = createFileRoute("/home")({
	component: HomeLayout,
});

function HomeLayout() {
	const { pendingPathname, resolvedPathname, routerStatus } = useRouterState({
		select: (state) => ({
			pendingPathname: normalizeRoutePathname(state.location.pathname),
			resolvedPathname: normalizeRoutePathname(
				state.resolvedLocation?.pathname ?? state.location.pathname,
			),
			routerStatus: state.status,
		}),
	});
	const { data: session, isPending } = authClient.useSession();
	const isNavigatingBetweenTabs =
		routerStatus === "pending" && pendingPathname !== resolvedPathname;

	if (isPending) {
		return (
			<main className="flex min-h-[calc(100vh-3.25rem)] items-center justify-center bg-neutral-50">
				<p className="text-sm text-neutral-500">Loading workspace…</p>
			</main>
		);
	}

	if (!session?.user) {
		return <Navigate to="/sign-in" replace />;
	}

	const userLabel = getUserLabel(session.user.name, session.user.email);
	const profileState = getHomeTabVisualState({
		pendingPathname,
		resolvedPathname,
		routerStatus,
		tabPathname: profileNavItem.to,
	});

	return (
		<main className="min-h-[calc(100vh-3.25rem)] bg-neutral-50 text-neutral-950">
			<div className="grid min-h-[calc(100vh-3.25rem)] grid-cols-[248px_minmax(0,1fr)]">
				<aside className="flex h-full flex-col border-r border-neutral-200 bg-white px-5 py-6">
					<nav className="flex flex-col gap-2" aria-label="Primary">
						{appTabs.map((tab) => {
							const tabState = getHomeTabVisualState({
								pendingPathname,
								resolvedPathname,
								routerStatus,
								tabPathname: tab.to,
							});
							const isPendingTarget = tabState === "pending";

							const Icon = tab.icon;

							return (
								<Link
									key={tab.to}
									to={tab.to}
									startTransition
									aria-busy={isPendingTarget || undefined}
									className={getSidebarLinkClasses(tabState)}
								>
									<Icon
										className="size-[1.125rem] shrink-0 opacity-90"
										strokeWidth={2}
										aria-hidden
									/>
									{tab.label}
								</Link>
							);
						})}
					</nav>

					<div className="mt-auto pt-6">
						<p className="px-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-neutral-400">
							Account
						</p>
						<SidebarProfileLink
							email={session.user.email}
							label={userLabel}
							state={profileState}
							to={profileNavItem.to}
						/>
					</div>
				</aside>

				<section
					aria-busy={isNavigatingBetweenTabs || undefined}
					className="min-w-0 px-4 py-4 sm:px-6 sm:py-6 lg:px-8 lg:py-8"
				>
					<Outlet />
				</section>
			</div>
		</main>
	);
}

type SidebarProfileLinkProps = {
	email?: string | null;
	label: string;
	state: HomeTabVisualState;
	to: "/home/profile";
};

function SidebarProfileLink({
	email,
	label,
	state,
	to,
}: SidebarProfileLinkProps) {
	const isActive = state === "active";
	const isPendingTarget = state === "pending";
	const initials = getUserInitials(label, email);

	return (
		<Link
			to={to}
			startTransition
			aria-busy={isPendingTarget || undefined}
			className={`${getSidebarLinkClasses(state)} mt-3 py-3`}
		>
			<div
				className={`flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
					isActive
						? "bg-white/15 text-white"
						: "bg-neutral-100 text-neutral-900"
				}`}
			>
				{initials}
			</div>
			<div className="min-w-0">
				<p className="truncate text-sm font-semibold">{label}</p>
				<p
					className={`truncate text-xs ${
						isActive
							? "text-neutral-300"
							: isPendingTarget
								? "text-neutral-600"
								: "text-neutral-500"
					}`}
				>
					{email?.trim() || "Open profile"}
				</p>
			</div>
		</Link>
	);
}

function getSidebarLinkClasses(state: HomeTabVisualState) {
	if (state === "active") {
		return "flex items-center gap-3 rounded-2xl border border-neutral-900 bg-neutral-900 px-4 py-2.5 text-sm font-semibold text-white no-underline transition-colors hover:bg-neutral-800 hover:text-white";
	}

	if (state === "pending") {
		return "flex items-center gap-3 rounded-2xl border border-neutral-300 bg-neutral-100 px-4 py-2.5 text-sm font-semibold text-neutral-950 no-underline transition-colors";
	}

	return "flex items-center gap-3 rounded-2xl border border-neutral-200 bg-white px-4 py-2.5 text-sm font-semibold text-neutral-900 no-underline transition-colors hover:border-neutral-400 hover:bg-neutral-100";
}

function getUserInitials(name?: string | null, email?: string | null) {
	const trimmedName = name?.trim();

	if (trimmedName) {
		const [first, second] = trimmedName.split(/\s+/);
		return `${first?.[0] ?? ""}${second?.[0] ?? first?.[1] ?? ""}`
			.toUpperCase()
			.slice(0, 2);
	}

	return (email?.trim().slice(0, 2) || "YO").toUpperCase();
}

function getUserLabel(name?: string | null, email?: string | null) {
	return name?.trim() || email?.trim() || "Your account";
}
