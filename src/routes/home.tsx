import {
	createFileRoute,
	Link,
	Navigate,
	Outlet,
	useRouterState,
} from "@tanstack/react-router";
import { authClient } from "#/lib/auth-client";

const appTabs = [
	{
		description: "Overview and next steps",
		label: "Home",
		to: "/home",
	},
	{
		description: "Calls queue and activity",
		label: "Calls",
		to: "/home/calls",
	},
	{
		description: "Inbox and follow-ups",
		label: "Emails",
		to: "/home/emails",
	},
	{
		description: "Threads and conversations",
		label: "Messages",
		to: "/home/messages",
	},
	{
		description: "Pipeline and prospects",
		label: "Leads",
		to: "/home/leads",
	},
] as const;

export const Route = createFileRoute("/home")({
	component: HomeLayout,
});

function HomeLayout() {
	const pathname = useRouterState({
		select: (state) => state.location.pathname,
	});
	const { data: session, isPending } = authClient.useSession();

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

	return (
		<main className="min-h-[calc(100vh-3.25rem)] bg-neutral-50 text-neutral-950">
			<div className="grid min-h-[calc(100vh-3.25rem)] grid-cols-[248px_minmax(0,1fr)]">
				<aside className="border-r border-neutral-200 bg-white px-5 py-6">
					<nav className="flex flex-col gap-2" aria-label="Primary">
						{appTabs.map((tab) => {
							const isActive = pathname === tab.to;

							return (
								<Link
									key={tab.to}
									to={tab.to}
									className={`rounded-2xl border px-4 py-3 no-underline transition ${
										isActive
											? "border-neutral-900 bg-neutral-900 text-white"
											: "border-neutral-200 bg-white text-neutral-900 hover:border-neutral-400 hover:bg-neutral-100"
									}`}
								>
									<span className="block text-sm font-semibold">
										{tab.label}
									</span>
									<span
										className={`mt-1 block text-sm ${
											isActive ? "text-neutral-300" : "text-neutral-500"
										}`}
									>
										{tab.description}
									</span>
								</Link>
								);
							})}
					</nav>
				</aside>

				<section className="min-w-0 px-4 py-4 sm:px-6 sm:py-6 lg:px-8 lg:py-8">
					<Outlet />
					</section>
				</div>
			</main>
	);
}
