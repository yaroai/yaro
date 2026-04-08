import { createFileRoute } from "@tanstack/react-router";

const overviewStats = [
	{ label: "Open calls", value: "12" },
	{ label: "Unread emails", value: "28" },
	{ label: "Tasks due today", value: "5" },
];

const upcomingItems = [
	{
		meta: "9:30 AM",
		title: "Review call transcripts from this morning",
	},
	{
		meta: "11:00 AM",
		title: "Respond to high-priority inbound emails",
	},
	{
		meta: "2:00 PM",
		title: "Prepare call notes for the afternoon handoff",
	},
];

export const Route = createFileRoute("/home/")({
	component: HomeIndexPage,
});

function HomeIndexPage() {
	return (
		<div className="space-y-8">
			<section className="rounded-[28px] border border-neutral-200 bg-white p-6 sm:p-8">
				<p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-neutral-500">
					Home
				</p>
				<div className="mt-3 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
					<div className="max-w-2xl">
						<h2 className="text-3xl font-semibold tracking-tight text-neutral-950">
							Everything important in one place.
						</h2>
						<p className="mt-3 text-sm leading-7 text-neutral-600 sm:text-base">
							This is the base shell for the authenticated app. We have the
							navigation in place, route-based content on the right, and room to
							layer in real data as calls and email workflows come online.
						</p>
					</div>
					<div className="rounded-full border border-neutral-900 px-4 py-2 text-sm font-medium text-neutral-900">
						Today&apos;s workspace
					</div>
				</div>
			</section>

			<section className="grid gap-4 md:grid-cols-3">
				{overviewStats.map((stat) => (
					<div
						key={stat.label}
						className="rounded-[24px] border border-neutral-200 bg-white p-5"
					>
						<p className="text-sm text-neutral-500">{stat.label}</p>
						<p className="mt-4 text-4xl font-semibold tracking-tight text-neutral-950">
							{stat.value}
						</p>
					</div>
				))}
			</section>

			<section className="grid gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
				<div className="rounded-[28px] border border-neutral-200 bg-white p-6">
					<div className="flex items-center justify-between gap-3">
						<h3 className="text-lg font-semibold text-neutral-950">
							Today&apos;s priorities
						</h3>
						<span className="text-sm text-neutral-500">3 queued items</span>
					</div>
					<div className="mt-5 space-y-3">
						{upcomingItems.map((item) => (
							<div
								key={item.title}
								className="rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-4"
							>
								<p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-neutral-500">
									{item.meta}
								</p>
								<p className="mt-2 text-sm font-medium leading-6 text-neutral-900">
									{item.title}
								</p>
							</div>
						))}
					</div>
				</div>

				<div className="rounded-[28px] border border-neutral-200 bg-neutral-950 p-6 text-white">
					<p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-neutral-400">
						Next
					</p>
					<h3 className="mt-3 text-2xl font-semibold tracking-tight">
						Calls and emails are ready for real content.
					</h3>
					<p className="mt-3 text-sm leading-7 text-neutral-300">
						The route shell is in place, so the next step is wiring each tab to
						real data and actions without reworking the layout.
					</p>
				</div>
			</section>
		</div>
	);
}
