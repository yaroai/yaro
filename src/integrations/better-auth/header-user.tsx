import { Link } from "@tanstack/react-router";

import { authClient } from "#/lib/auth-client";

type BetterAuthHeaderProps = {
	isAuthenticated: boolean;
	isPending: boolean;
};

export default function BetterAuthHeader({
	isAuthenticated,
	isPending,
}: BetterAuthHeaderProps) {
	if (isPending) {
		return <div className="h-9 w-16 animate-pulse rounded bg-neutral-100" />;
	}

	if (isAuthenticated) {
		return (
			<button
				type="button"
				onClick={() => {
					void authClient.signOut();
				}}
				className="h-9 rounded-md border border-neutral-900 bg-neutral-900 px-4 text-sm font-medium text-white hover:bg-neutral-800"
			>
				Sign out
			</button>
		);
	}

	return (
		<Link
			to="/sign-in"
			className="inline-flex h-9 items-center rounded-md border border-neutral-900 bg-white px-4 text-sm font-medium text-neutral-900 no-underline hover:bg-neutral-100"
		>
			Sign in
		</Link>
	);
}
