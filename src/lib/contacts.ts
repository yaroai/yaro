import { queryOptions } from "@tanstack/react-query";

export type Contact = {
	email: string | null;
	id: number;
	name: string;
	phoneNumber: string | null;
};

type ContactsResponse = {
	contacts: Contact[];
};

export const contactsQueryKey = ["contacts"] as const;

export const contactsQueryOptions = () =>
	queryOptions({
		queryKey: contactsQueryKey,
		queryFn: async ({ signal }) => {
			const response = await fetch("/api/contacts", {
				credentials: "same-origin",
				headers: {
					accept: "application/json",
				},
				signal,
			});

			if (!response.ok) {
				throw new Error("Failed to load contacts.");
			}

			const payload = (await response.json()) as ContactsResponse;
			return payload.contacts;
		},
		staleTime: 30_000,
	});

export type CreateContactInput = {
	email?: string;
	name: string;
	phoneNumber?: string;
};

async function readContactsApiError(response: Response) {
	try {
		const data = (await response.json()) as {
			message?: string;
			statusMessage?: string;
		};
		return (
			data.message ??
			data.statusMessage ??
			`Request failed (${response.status})`
		);
	} catch {
		return `Request failed (${response.status})`;
	}
}

export async function createContact(
	input: CreateContactInput,
): Promise<Contact> {
	const response = await fetch("/api/contacts", {
		body: JSON.stringify({
			email: input.email?.trim() ?? "",
			name: input.name.trim(),
			phoneNumber: input.phoneNumber?.trim() ?? "",
		}),
		credentials: "same-origin",
		headers: {
			"content-type": "application/json",
		},
		method: "POST",
	});

	if (!response.ok) {
		throw new Error(await readContactsApiError(response));
	}

	const payload = (await response.json()) as { contact?: Contact };
	if (!payload.contact) {
		throw new Error("Failed to create contact.");
	}

	return payload.contact;
}
