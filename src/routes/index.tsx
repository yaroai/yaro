import { createFileRoute, Navigate } from "@tanstack/react-router";
import { authClient } from "#/lib/auth-client";

export const Route = createFileRoute("/")({ component: IndexRedirect });

function IndexRedirect() {
	const { data: session, isPending } = authClient.useSession();

	if (isPending) {
		return (
			<main className="flex min-h-[calc(100vh-3.25rem)] items-center justify-center bg-white">
				<p className="text-sm text-neutral-500">Loading…</p>
			</main>
		);
	}

	if (session?.user) {
		return <Navigate to="/home" replace />;
	}

	return <Navigate to="/sign-in" replace />;
}
