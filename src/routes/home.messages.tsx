import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import {
	createColumnHelper,
	flexRender,
	getCoreRowModel,
	getSortedRowModel,
	type SortingState,
	useReactTable,
} from "@tanstack/react-table";
import { useMemo, useState } from "react";
import { inboundMessagesQueryOptions } from "#/lib/messages";
import type { InboundMessage } from "#/lib/sendblue";

export const Route = createFileRoute("/home/messages")({
	loader: ({ context }) =>
		context.queryClient.ensureQueryData(inboundMessagesQueryOptions()),
	component: MessagesPage,
});

function MessagesPage() {
	const { data: messages = [], isFetching } = useQuery(
		inboundMessagesQueryOptions(),
	);
	const [sorting, setSorting] = useState<SortingState>([
		{ desc: true, id: "dateSent" },
	]);
	const columns = useInboundMessageColumns();
	const table = useReactTable({
		columns,
		data: messages,
		getCoreRowModel: getCoreRowModel(),
		getSortedRowModel: getSortedRowModel(),
		onSortingChange: setSorting,
		state: {
			sorting,
		},
	});

	return (
		<div className="space-y-6">
			<section className="rounded-[28px] border border-neutral-200 bg-white p-6 sm:p-8">
				<p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-neutral-500">
					Messages
				</p>
				<h2 className="mt-3 text-3xl font-semibold tracking-tight text-neutral-950">
					Incoming texts land here automatically.
				</h2>
				<p className="mt-3 max-w-2xl text-sm leading-7 text-neutral-600 sm:text-base">
					The dashboard now reads from the Sendblue receive webhook and shows
					each inbound message as a row. New texts are deduplicated by
					<code className="mx-1 rounded bg-neutral-100 px-1.5 py-0.5 text-[12px] text-neutral-700">
						message_handle
					</code>
					and the table refreshes in the background.
				</p>
			</section>

			<section className="rounded-[28px] border border-neutral-200 bg-white p-6">
				<div className="flex items-center justify-between gap-3">
					<h3 className="text-lg font-semibold text-neutral-950">
						Inbound message log
					</h3>
					<span className="text-sm text-neutral-500">
						{messages.length} {messages.length === 1 ? "message" : "messages"}
						{isFetching ? " • syncing" : ""}
					</span>
				</div>
				{messages.length === 0 ? (
					<div className="mt-5 rounded-2xl border border-dashed border-neutral-300 bg-neutral-50 px-5 py-10 text-center">
						<p className="text-sm font-medium text-neutral-900">
							No inbound texts yet.
						</p>
						<p className="mt-2 text-sm text-neutral-500">
							Once Sendblue starts posting to the receive webhook, new messages
							will appear here.
						</p>
					</div>
				) : (
					<div className="mt-5 overflow-hidden rounded-2xl border border-neutral-200">
						<div className="overflow-x-auto">
							<table className="min-w-full border-collapse text-left">
								<thead className="bg-neutral-50">
									{table.getHeaderGroups().map((headerGroup) => (
										<tr key={headerGroup.id}>
											{headerGroup.headers.map((header) => (
												<th
													key={header.id}
													className="px-4 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-neutral-500"
												>
													{header.isPlaceholder ? null : (
														<button
															type="button"
															className="inline-flex items-center gap-1 text-left"
															onClick={header.column.getToggleSortingHandler()}
														>
															{flexRender(
																header.column.columnDef.header,
																header.getContext(),
															)}
															<span className="text-neutral-400">
																{header.column.getIsSorted() === "asc"
																	? "↑"
																	: header.column.getIsSorted() === "desc"
																		? "↓"
																		: ""}
															</span>
														</button>
													)}
												</th>
											))}
										</tr>
									))}
								</thead>
								<tbody>
									{table.getRowModel().rows.map((row) => (
										<tr
											key={row.id}
											className="border-t border-neutral-200 align-top"
										>
											{row.getVisibleCells().map((cell) => (
												<td
													key={cell.id}
													className="px-4 py-4 text-sm text-neutral-700"
												>
													{flexRender(
														cell.column.columnDef.cell,
														cell.getContext(),
													)}
												</td>
											))}
										</tr>
									))}
								</tbody>
							</table>
						</div>
					</div>
				)}
			</section>
		</div>
	);
}

const columnHelper = createColumnHelper<InboundMessage>();

function useInboundMessageColumns() {
	return useMemo(
		() => [
			columnHelper.accessor("dateSent", {
				cell: ({ row }) => (
					<div>
						<p className="font-medium text-neutral-950">
							{formatDate(row.original.dateSent)}
						</p>
						<p className="mt-1 text-xs text-neutral-500">
							Updated {formatDate(row.original.dateUpdated)}
						</p>
					</div>
				),
				header: "Received",
				sortingFn: "datetime",
			}),
			columnHelper.accessor("fromNumber", {
				cell: ({ row }) => (
					<div>
						<p className="font-medium text-neutral-950">
							{row.original.fromNumber}
						</p>
						<p className="mt-1 text-xs text-neutral-500">
							To {row.original.sendblueNumber ?? row.original.toNumber}
						</p>
					</div>
				),
				header: "Contact",
			}),
			columnHelper.accessor("content", {
				cell: ({ row }) => (
					<div className="max-w-xl">
						<p className="whitespace-pre-wrap leading-6 text-neutral-900">
							{row.original.content || "Media-only message"}
						</p>
						{row.original.mediaUrl ? (
							<a
								className="mt-2 inline-flex text-xs font-medium text-neutral-600 underline-offset-4 hover:text-neutral-900 hover:underline"
								href={row.original.mediaUrl}
								rel="noreferrer"
								target="_blank"
							>
								Open media
							</a>
						) : null}
					</div>
				),
				header: "Message",
			}),
			columnHelper.accessor("service", {
				cell: ({ row }) => (
					<div>
						<p className="font-medium text-neutral-950">
							{row.original.service ?? "Unknown"}
						</p>
						<p className="mt-1 text-xs text-neutral-500">
							{row.original.plan ?? "No plan info"}
						</p>
					</div>
				),
				header: "Channel",
			}),
			columnHelper.accessor("status", {
				cell: ({ row }) => (
					<span className="rounded-full border border-neutral-300 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-neutral-700">
						{row.original.status}
					</span>
				),
				header: "Status",
			}),
		],
		[],
	);
}

function formatDate(value: string) {
	return new Intl.DateTimeFormat("en-US", {
		dateStyle: "medium",
		timeStyle: "short",
	}).format(new Date(value));
}
