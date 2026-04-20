import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
	contactsQueryKey,
	contactsQueryOptions,
	createContact,
} from "#/lib/contacts";

export const Route = createFileRoute("/home/contacts")({
	loader: ({ context }) =>
		context.queryClient.ensureQueryData(contactsQueryOptions()),
	component: ContactsPage,
});

function ContactsPage() {
	const queryClient = useQueryClient();
	const { data: contacts = [], isFetching } = useQuery(contactsQueryOptions());
	const [name, setName] = useState("");
	const [email, setEmail] = useState("");
	const [phoneNumber, setPhoneNumber] = useState("");

	const addMutation = useMutation({
		mutationFn: createContact,
		onSuccess: async () => {
			setName("");
			setEmail("");
			setPhoneNumber("");
			await queryClient.invalidateQueries({ queryKey: contactsQueryKey });
		},
	});

	return (
		<div className="space-y-6">
			<section className="rounded-[28px] border border-neutral-200 bg-white p-6 sm:p-8">
				<p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-neutral-500">
					Contacts
				</p>
				<h2 className="mt-3 text-3xl font-semibold tracking-tight text-neutral-950">
					Simple contact details, all in one place.
				</h2>
				<p className="mt-3 max-w-2xl text-sm leading-7 text-neutral-600 sm:text-base">
					This view reads directly from the contacts table and keeps the first
					version intentionally narrow: just names, email addresses, and phone
					numbers.
				</p>
			</section>

			<section className="rounded-[28px] border border-neutral-200 bg-white p-6">
				<div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
					<h3 className="text-lg font-semibold text-neutral-950">
						Contact directory
					</h3>
					<span className="text-sm text-neutral-500">
						{contacts.length} {contacts.length === 1 ? "contact" : "contacts"}
						{isFetching ? " • refreshing" : ""}
					</span>
				</div>

				<form
					className="mt-6 grid gap-4 rounded-2xl border border-neutral-200 bg-neutral-50/50 p-4 sm:grid-cols-2 lg:grid-cols-4"
					onSubmit={(event) => {
						event.preventDefault();
						if (!name.trim() || addMutation.isPending) {
							return;
						}
						addMutation.mutate({
							email: email.trim() || undefined,
							name: name.trim(),
							phoneNumber: phoneNumber.trim() || undefined,
						});
					}}
				>
					<div className="sm:col-span-2 lg:col-span-1">
						<label
							htmlFor="contact-name"
							className="block text-xs font-semibold uppercase tracking-[0.12em] text-neutral-500"
						>
							Name
						</label>
						<input
							id="contact-name"
							type="text"
							autoComplete="name"
							value={name}
							onChange={(e) => {
								setName(e.target.value);
							}}
							placeholder="Jane Doe"
							className="mt-2 w-full rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 outline-none ring-neutral-900/10 placeholder:text-neutral-400 focus:border-neutral-300 focus:ring-2"
						/>
					</div>
					<div>
						<label
							htmlFor="contact-email"
							className="block text-xs font-semibold uppercase tracking-[0.12em] text-neutral-500"
						>
							Email
						</label>
						<input
							id="contact-email"
							type="email"
							autoComplete="email"
							value={email}
							onChange={(e) => {
								setEmail(e.target.value);
							}}
							placeholder="jane@company.com"
							className="mt-2 w-full rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 outline-none ring-neutral-900/10 placeholder:text-neutral-400 focus:border-neutral-300 focus:ring-2"
						/>
					</div>
					<div>
						<label
							htmlFor="contact-phone"
							className="block text-xs font-semibold uppercase tracking-[0.12em] text-neutral-500"
						>
							Phone
						</label>
						<input
							id="contact-phone"
							type="tel"
							autoComplete="tel"
							value={phoneNumber}
							onChange={(e) => {
								setPhoneNumber(e.target.value);
							}}
							placeholder="+1 555 0100"
							className="mt-2 w-full rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 outline-none ring-neutral-900/10 placeholder:text-neutral-400 focus:border-neutral-300 focus:ring-2"
						/>
					</div>
					<div className="flex flex-col justify-end sm:col-span-2 lg:col-span-1">
						<button
							type="submit"
							disabled={!name.trim() || addMutation.isPending}
							className="rounded-xl bg-neutral-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-neutral-700 disabled:cursor-not-allowed disabled:bg-neutral-200 disabled:text-neutral-400"
						>
							{addMutation.isPending ? "Adding…" : "Add contact"}
						</button>
					</div>
					{addMutation.isError ? (
						<p className="text-sm text-red-600 sm:col-span-2 lg:col-span-4">
							{addMutation.error instanceof Error
								? addMutation.error.message
								: "Could not add contact."}
						</p>
					) : null}
				</form>

				<div className="mt-5 overflow-hidden rounded-2xl border border-neutral-200">
					<div className="overflow-x-auto">
						<table className="min-w-full border-collapse text-left">
							<thead className="bg-neutral-50">
								<tr>
									<th className="px-4 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-neutral-500">
										Name
									</th>
									<th className="px-4 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-neutral-500">
										Email
									</th>
									<th className="px-4 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-neutral-500">
										Phone
									</th>
								</tr>
							</thead>
							<tbody>
								{contacts.length > 0 ? (
									contacts.map((contact) => (
										<tr
											key={contact.id}
											className="border-t border-neutral-200"
										>
											<td className="px-4 py-4 text-sm font-medium text-neutral-950">
												{contact.name}
											</td>
											<td className="px-4 py-4 text-sm text-neutral-700">
												{contact.email ?? "—"}
											</td>
											<td className="px-4 py-4 text-sm text-neutral-700">
												{contact.phoneNumber ?? "—"}
											</td>
										</tr>
									))
								) : (
									<tr className="border-t border-neutral-200">
										<td
											colSpan={3}
											className="px-4 py-10 text-center text-sm text-neutral-500"
										>
											No contacts yet.
										</td>
									</tr>
								)}
							</tbody>
						</table>
					</div>
				</div>
			</section>
		</div>
	);
}
