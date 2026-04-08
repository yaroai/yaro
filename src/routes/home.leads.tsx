import { createFileRoute } from "@tanstack/react-router";

const leadSummary = [
	{ label: "New leads", value: "18" },
	{ label: "Qualified", value: "7" },
	{ label: "Needs follow-up", value: "11" },
];

const leadList = [
	{ company: "Northwind Labs", owner: "Ava", stage: "New" },
	{ company: "Peakline Health", owner: "Marcus", stage: "Qualified" },
	{ company: "Sable Systems", owner: "Nina", stage: "Follow-up" },
];

export const Route = createFileRoute("/home/leads")({
	component: LeadsPage,
});

function LeadsPage() {
	return (
		<div className="space-y-6">
			<section className="rounded-[28px] border border-neutral-200 bg-white p-6 sm:p-8">
				<p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-neutral-500">
					Leads
				</p>
				<h2 className="mt-3 text-3xl font-semibold tracking-tight text-neutral-950">
					Track pipeline without leaving the workspace.
				</h2>
				<p className="mt-3 max-w-2xl text-sm leading-7 text-neutral-600 sm:text-base">
					This tab gives us the slot for lead intake, qualification, and
					ownership once the real pipeline model is ready.
				</p>
			</section>

			<section className="grid gap-4 md:grid-cols-3">
				{leadSummary.map((item) => (
					<div
						key={item.label}
						className="rounded-[24px] border border-neutral-200 bg-neutral-950 p-5 text-white"
					>
						<p className="text-sm text-neutral-400">{item.label}</p>
						<p className="mt-4 text-4xl font-semibold tracking-tight">
							{item.value}
						</p>
					</div>
				))}
			</section>

			<section className="rounded-[28px] border border-neutral-200 bg-white p-6">
				<div className="flex items-center justify-between gap-3">
					<h3 className="text-lg font-semibold text-neutral-950">
						Lead list
					</h3>
					<span className="text-sm text-neutral-500">3 active entries</span>
				</div>
				<div className="mt-5 space-y-3">
					{leadList.map((lead) => (
						<div
							key={lead.company}
							className="flex flex-col gap-3 rounded-2xl border border-neutral-200 px-4 py-4 sm:flex-row sm:items-center sm:justify-between"
						>
							<div>
								<p className="text-sm font-semibold text-neutral-950">
									{lead.company}
								</p>
								<p className="mt-1 text-sm text-neutral-500">
									Owner: {lead.owner}
								</p>
							</div>
							<span className="rounded-full border border-neutral-300 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-neutral-600">
								{lead.stage}
							</span>
						</div>
					))}
				</div>
			</section>
		</div>
	);
}
