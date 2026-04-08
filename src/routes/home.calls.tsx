import { createFileRoute } from "@tanstack/react-router";

const callQueue = [
	{ assignee: "Ava", status: "Ready", title: "Outbound intro follow-up" },
	{ assignee: "Marcus", status: "Scheduled", title: "Product walkthrough" },
	{ assignee: "Nina", status: "Waiting", title: "Voicemail review" },
];

const recentCalls = [
	{ detail: "02:14", person: "Brightline Health" },
	{ detail: "11:08", person: "Northstar Logistics" },
	{ detail: "07:42", person: "Axiom Studio" },
];

export const Route = createFileRoute("/home/calls")({
	component: CallsPage,
});

function CallsPage() {
	return (
		<div className="space-y-6">
			<section className="rounded-[28px] border border-neutral-200 bg-white p-6 sm:p-8">
				<p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-neutral-500">
					Calls
				</p>
				<h2 className="mt-3 text-3xl font-semibold tracking-tight text-neutral-950">
					Queue, monitor, and follow up on active conversations.
				</h2>
				<p className="mt-3 max-w-2xl text-sm leading-7 text-neutral-600 sm:text-base">
					This tab is a placeholder for the calling workflow. The layout already
					supports a focused work area for queue state, live call details, and
					post-call actions.
				</p>
			</section>

			<section className="grid gap-4 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
				<div className="rounded-[28px] border border-neutral-200 bg-white p-6">
					<div className="flex items-center justify-between gap-3">
						<h3 className="text-lg font-semibold text-neutral-950">
							Current queue
						</h3>
						<span className="text-sm text-neutral-500">3 calls</span>
					</div>
					<div className="mt-5 space-y-3">
						{callQueue.map((call) => (
							<div
								key={call.title}
								className="rounded-2xl border border-neutral-200 px-4 py-4"
							>
								<div className="flex items-center justify-between gap-3">
									<p className="text-sm font-semibold text-neutral-950">
										{call.title}
									</p>
									<span className="rounded-full border border-neutral-300 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-neutral-600">
										{call.status}
									</span>
								</div>
								<p className="mt-2 text-sm text-neutral-500">
									Owner: {call.assignee}
								</p>
							</div>
						))}
					</div>
				</div>

				<div className="rounded-[28px] border border-neutral-200 bg-neutral-100 p-6">
					<h3 className="text-lg font-semibold text-neutral-950">
						Recent calls
					</h3>
					<div className="mt-5 space-y-3">
						{recentCalls.map((call) => (
							<div
								key={call.person}
								className="flex items-center justify-between rounded-2xl border border-neutral-200 bg-white px-4 py-4"
							>
								<div>
									<p className="text-sm font-medium text-neutral-900">
										{call.person}
									</p>
									<p className="mt-1 text-sm text-neutral-500">
										Last conversation length
									</p>
								</div>
								<span className="text-sm font-semibold text-neutral-900">
									{call.detail}
								</span>
							</div>
						))}
					</div>
				</div>
			</section>
		</div>
	);
}
