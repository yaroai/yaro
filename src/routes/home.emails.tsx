import { createFileRoute } from "@tanstack/react-router";

const inboxGroups = [
	{ count: "14", label: "Needs reply" },
	{ count: "6", label: "Waiting on customer" },
	{ count: "9", label: "Drafts to review" },
];

const emailThreads = [
	{
		status: "New",
		subject: "Pricing follow-up for Q2 rollout",
		sender: "Jordan from Peakline",
	},
	{
		status: "Draft",
		subject: "Recap from yesterday's onboarding call",
		sender: "Team inbox",
	},
	{
		status: "Waiting",
		subject: "Contract signature confirmation",
		sender: "Lena at Sable",
	},
];

export const Route = createFileRoute("/home/emails")({
	component: EmailsPage,
});

function EmailsPage() {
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
					This tab sets up the email workspace. The right pane is ready for
					thread lists, filters, and drafting tools once we connect the real
					inbox state.
				</p>
			</section>

			<section className="grid gap-4 md:grid-cols-3">
				{inboxGroups.map((group) => (
					<div
						key={group.label}
						className="rounded-[24px] border border-neutral-200 bg-neutral-950 p-5 text-white"
					>
						<p className="text-sm text-neutral-400">{group.label}</p>
						<p className="mt-4 text-4xl font-semibold tracking-tight">
							{group.count}
						</p>
					</div>
				))}
			</section>

			<section className="rounded-[28px] border border-neutral-200 bg-white p-6">
				<div className="flex items-center justify-between gap-3">
					<h3 className="text-lg font-semibold text-neutral-950">
						Important threads
					</h3>
					<span className="text-sm text-neutral-500">Prioritized by inbox</span>
				</div>
				<div className="mt-5 space-y-3">
					{emailThreads.map((thread) => (
						<div
							key={thread.subject}
							className="rounded-2xl border border-neutral-200 px-4 py-4"
						>
							<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
								<div>
									<p className="text-sm font-semibold text-neutral-950">
										{thread.subject}
									</p>
									<p className="mt-1 text-sm text-neutral-500">
										{thread.sender}
									</p>
								</div>
								<span className="rounded-full border border-neutral-300 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-neutral-600">
									{thread.status}
								</span>
							</div>
						</div>
					))}
				</div>
			</section>
		</div>
	);
}
