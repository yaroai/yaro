import { createFileRoute } from "@tanstack/react-router";
import { authClient } from "#/lib/auth-client";

export const Route = createFileRoute("/home/profile")({
	component: ProfilePage,
});

function ProfilePage() {
	const { data: session, isPending } = authClient.useSession();

	if (isPending) {
		return (
			<div className="space-y-6">
				<section className="rounded-[28px] border border-neutral-200 bg-white p-6 sm:p-8">
					<div className="h-3 w-24 animate-pulse rounded bg-neutral-100" />
					<div className="mt-4 h-10 w-56 animate-pulse rounded bg-neutral-100" />
					<div className="mt-3 h-5 w-full max-w-2xl animate-pulse rounded bg-neutral-100" />
				</section>
			</div>
		);
	}

	const user = session?.user;

	if (!user) {
		return null;
	}

	const displayName = user.name?.trim() || "Unnamed account";
	const email = user.email?.trim() || "No email on file";
	const initials = getUserInitials(user.name, user.email);
	const onboardingStatus = user.hasSeenOnboarding
		? "Complete"
		: "Not completed";

	return (
		<div className="mx-auto max-w-5xl space-y-6">
			<section className="rounded-[28px] border border-neutral-200 bg-white p-6 sm:p-8">
				<p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-neutral-500">
					Profile
				</p>
				<div className="mt-5 flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
					<div className="flex items-center gap-4">
						{user.image?.trim() ? (
							<img
								src={user.image}
								alt={`${displayName} avatar`}
								className="size-[4.5rem] rounded-full border border-neutral-200 object-cover"
							/>
						) : (
							<div className="flex size-[4.5rem] items-center justify-center rounded-full bg-neutral-900 text-2xl font-semibold text-white">
								{initials}
							</div>
						)}
						<div>
							<h2 className="text-3xl font-semibold tracking-tight text-neutral-950">
								{displayName}
							</h2>
							<p className="mt-2 text-sm leading-7 text-neutral-600 sm:text-base">
								{email}
							</p>
						</div>
					</div>
					<div className="rounded-[24px] border border-neutral-200 bg-neutral-50 px-5 py-4">
						<p className="text-xs font-semibold uppercase tracking-[0.12em] text-neutral-500">
							Account status
						</p>
						<p className="mt-3 text-2xl font-semibold tracking-tight text-neutral-950">
							Active
						</p>
						<p className="mt-2 text-sm text-neutral-500">
							Your account is available in this workspace right now.
						</p>
					</div>
				</div>
			</section>

			<section className="grid gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
				<div className="rounded-[28px] border border-neutral-200 bg-white p-6">
					<h3 className="text-lg font-semibold text-neutral-950">
						Account details
					</h3>
					<div className="mt-5 grid gap-4 sm:grid-cols-2">
						<ProfileField label="Full name" value={displayName} />
						<ProfileField label="Email" value={email} />
						<ProfileField label="User ID" value={user.id} />
						<ProfileField
							label="Profile photo"
							value={user.image?.trim() ? "Connected" : "Not set"}
						/>
					</div>
				</div>

				<div className="rounded-[28px] border border-neutral-200 bg-neutral-100 p-6">
					<h3 className="text-lg font-semibold text-neutral-950">
						Workspace setup
					</h3>
					<div className="mt-5 space-y-3">
						<StatusCard
							label="Onboarding"
							value={onboardingStatus}
							description={
								user.hasSeenOnboarding
									? "Your intro flow is complete."
									: "The workspace can still show onboarding guidance."
							}
						/>
						<StatusCard
							label="Authentication"
							value="Better Auth"
							description="This session is being managed by the existing auth integration."
						/>
					</div>
				</div>
			</section>
		</div>
	);
}

function ProfileField(props: { label: string; value: string }) {
	return (
		<div className="rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-4">
			<p className="text-xs font-semibold uppercase tracking-[0.12em] text-neutral-500">
				{props.label}
			</p>
			<p className="mt-3 break-all text-sm font-medium text-neutral-950">
				{props.value}
			</p>
		</div>
	);
}

function StatusCard(props: {
	description: string;
	label: string;
	value: string;
}) {
	return (
		<div className="rounded-2xl border border-neutral-200 bg-white px-4 py-4">
			<p className="text-xs font-semibold uppercase tracking-[0.12em] text-neutral-500">
				{props.label}
			</p>
			<p className="mt-3 text-lg font-semibold text-neutral-950">
				{props.value}
			</p>
			<p className="mt-2 text-sm leading-6 text-neutral-500">
				{props.description}
			</p>
		</div>
	);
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
