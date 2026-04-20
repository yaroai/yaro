import {
	createFileRoute,
	Link,
	Navigate,
	useNavigate,
} from "@tanstack/react-router";
import { Chrome } from "lucide-react";
import { useState } from "react";
import { authClient } from "#/lib/auth-client";

export const Route = createFileRoute("/sign-in")({
	component: SignInPage,
});

type AuthMode = "sign-in" | "sign-up";

function SignInPage() {
	const navigate = useNavigate();
	const { data: session, isPending: sessionPending } = authClient.useSession();
	const [mode, setMode] = useState<AuthMode>("sign-in");
	const [name, setName] = useState("");
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [busy, setBusy] = useState(false);
	const [googleBusy, setGoogleBusy] = useState(false);

	const isSignUp = mode === "sign-up";

	async function handleSubmit() {
		setError(null);
		setBusy(true);

		try {
			const result = isSignUp
				? await authClient.signUp.email({
						name,
						email,
						password,
					})
				: await authClient.signIn.email({
						email,
						password,
					});

			if (result.error) {
				setError(
					result.error.message ??
						(isSignUp ? "Sign up failed" : "Sign in failed"),
				);
				return;
			}

			void navigate({ to: "/home", replace: true });
		} finally {
			setBusy(false);
		}
	}

	async function handleGoogleSignIn() {
		setError(null);
		setGoogleBusy(true);

		try {
			const callbackURL =
				typeof window === "undefined"
					? "/home"
					: new URL("/home", window.location.origin).toString();
			const errorCallbackURL =
				typeof window === "undefined"
					? "/sign-in?google=error"
					: new URL("/sign-in?google=error", window.location.origin).toString();
			const { data, error: socialError } = await authClient.signIn.social({
				provider: "google",
				callbackURL,
				errorCallbackURL,
				disableRedirect: true,
			});

			if (socialError) {
				setError(socialError.message ?? "Google sign in failed");
				return;
			}

			if (!data?.url) {
				setError("Google sign in did not return a redirect URL.");
				return;
			}

			window.location.assign(data.url);
		} finally {
			setGoogleBusy(false);
		}
	}

	if (sessionPending) {
		return (
			<main className="flex min-h-[calc(100vh-3.25rem)] items-center justify-center bg-white">
				<p className="text-sm text-neutral-500">Loading…</p>
			</main>
		);
	}

	if (session?.user) {
		return <Navigate to="/home" replace />;
	}

	return (
		<main className="flex min-h-[calc(100vh-3.25rem)] items-center justify-center bg-white px-4">
			<div className="w-full max-w-sm">
				<div className="mb-6 flex items-center justify-between gap-3">
					<h1 className="text-xl font-semibold text-neutral-900">
						{isSignUp ? "Create account" : "Sign in"}
					</h1>
					<button
						type="button"
						onClick={() => {
							setMode(isSignUp ? "sign-in" : "sign-up");
							setError(null);
						}}
						className="text-sm font-medium text-neutral-600 hover:text-neutral-900"
					>
						{isSignUp ? "Have an account?" : "Need an account?"}
					</button>
				</div>
				<form
					className="flex flex-col gap-3"
					onSubmit={(e) => {
						e.preventDefault();
						void handleSubmit();
					}}
				>
					<button
						type="button"
						onClick={() => {
							void handleGoogleSignIn();
						}}
						disabled={busy || googleBusy}
						className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-neutral-300 bg-white px-4 text-sm font-medium text-neutral-900 transition hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-50"
					>
						<Chrome className="h-4 w-4" />
						{googleBusy ? "Redirecting to Google…" : "Continue with Google"}
					</button>
					<div className="relative py-1">
						<div className="absolute inset-0 flex items-center">
							<div className="w-full border-t border-neutral-200" />
						</div>
						<div className="relative flex justify-center">
							<span className="bg-white px-3 text-xs font-medium uppercase tracking-[0.14em] text-neutral-400">
								Or use email
							</span>
						</div>
					</div>
					{isSignUp ? (
						<label className="flex flex-col gap-1 text-sm text-neutral-700">
							Name
							<input
								type="text"
								autoComplete="name"
								required
								value={name}
								onChange={(ev) => setName(ev.target.value)}
								className="rounded-md border border-neutral-300 px-3 py-2 text-neutral-900"
							/>
						</label>
					) : null}
					<label className="flex flex-col gap-1 text-sm text-neutral-700">
						Email
						<input
							type="email"
							autoComplete="email"
							required
							value={email}
							onChange={(ev) => setEmail(ev.target.value)}
							className="rounded-md border border-neutral-300 px-3 py-2 text-neutral-900"
						/>
					</label>
					<label className="flex flex-col gap-1 text-sm text-neutral-700">
						Password
						<input
							type="password"
							autoComplete={isSignUp ? "new-password" : "current-password"}
							required
							value={password}
							onChange={(ev) => setPassword(ev.target.value)}
							className="rounded-md border border-neutral-300 px-3 py-2 text-neutral-900"
						/>
					</label>
					{error ? (
						<p className="m-0 text-sm text-red-600" role="alert">
							{error}
						</p>
					) : null}
					<div className="mt-2 flex items-center justify-between gap-3">
						<Link
							to="/"
							className="text-sm font-medium text-neutral-600 no-underline hover:text-neutral-900"
						>
							Cancel
						</Link>
						<button
							type="submit"
							disabled={busy || googleBusy}
							className="h-9 rounded-md border border-neutral-300 bg-neutral-900 px-4 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
						>
							{busy
								? isSignUp
									? "Creating account…"
									: "Signing in…"
								: isSignUp
									? "Create account"
									: "Sign in"}
						</button>
					</div>
				</form>
				<p className="mt-6 text-center text-xs leading-6 text-neutral-500">
					By continuing, you agree to the{" "}
					<Link
						to="/terms"
						className="font-medium text-neutral-700 no-underline hover:text-neutral-950"
					>
						Terms of Service
					</Link>{" "}
					and acknowledge the{" "}
					<Link
						to="/privacy"
						className="font-medium text-neutral-700 no-underline hover:text-neutral-950"
					>
						Privacy Policy
					</Link>
					.
				</p>
			</div>
		</main>
	);
}
