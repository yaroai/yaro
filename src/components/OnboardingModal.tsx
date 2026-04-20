import { useState } from "react";

type OnboardingModalProps = {
	initialStep?: 1 | 2;
	isSaving?: boolean;
	error?: string | null;
	onClose: () => void;
	onConnectGoogle: () => void;
	onDisconnectGoogle?: () => void;
	onRetry?: () => void;
	savingLabel?: string;
	googleConnection?: {
		configured: boolean;
		connected: boolean;
		email: string | null;
		isDisconnecting: boolean;
		isLoading: boolean;
	};
};

const discoveryChannels = [
	"Instagram",
	"Friend",
	"Search",
	"X / Twitter",
	"Newsletter",
	"Other",
];

export default function OnboardingModal({
	initialStep = 1,
	isSaving = false,
	error = null,
	onClose,
	onConnectGoogle,
	onDisconnectGoogle,
	onRetry,
	savingLabel = "Saving your onboarding state...",
	googleConnection,
}: OnboardingModalProps) {
	const [step, setStep] = useState<1 | 2>(initialStep);
	const [selectedChannel, setSelectedChannel] = useState<string | null>(null);
	const prompt =
		step === 1
			? selectedChannel
				? `Selected: ${selectedChannel}`
				: "Pick the one that fits best."
			: getRelationshipPrompt(googleConnection);

	return (
		<div
			className="fixed inset-0 z-40 flex items-center justify-center p-4 sm:p-6"
			role="dialog"
			aria-modal="true"
			aria-labelledby="onboarding-title"
		>
			<div className="absolute inset-0 bg-[rgba(0,0,0,0.28)] backdrop-blur-md" />
			<div className="relative w-full max-w-2xl overflow-hidden rounded-[32px] border border-[color:var(--line)] bg-[color:var(--surface-strong)] shadow-[0_32px_90px_rgba(0,0,0,0.2)]">
				<div className="absolute inset-x-10 top-0 h-px bg-white/80" />
				<div className="absolute -left-20 top-0 h-56 w-56 rounded-full bg-[color:var(--hero-a)] blur-3xl" />
				<div className="absolute -right-16 bottom-0 h-48 w-48 rounded-full bg-[color:var(--hero-b)] blur-3xl" />

				<div className="relative space-y-8 p-6 sm:p-8">
					<div className="space-y-3">
						<p className="island-kicker">Welcome to Yaro</p>
						<div className="space-y-2">
							<h2
								id="onboarding-title"
								className="display-title text-3xl leading-tight text-[color:var(--sea-ink)] sm:text-[2.5rem]"
							>
								{step === 1
									? "One quick question before you jump in."
									: "Bring your relationships to Yaro"}
							</h2>
							<p className="max-w-xl text-sm leading-6 text-[color:var(--sea-ink-soft)] sm:text-base">
								{step === 1
									? "How did you hear about us?"
									: googleConnection?.connected
										? "Your Google account is linked. You can disconnect it here if you want to switch accounts."
										: "Connect Google to pull in contacts and context from Gmail. You can skip and add this later."}
							</p>
						</div>
					</div>

					{step === 1 ? (
						<div className="grid gap-3 sm:grid-cols-2">
							{discoveryChannels.map((channel) => {
								const isActive = selectedChannel === channel;

								return (
									<button
										key={channel}
										type="button"
										onClick={() => setSelectedChannel(channel)}
										aria-pressed={isActive}
										className={`rounded-[22px] border px-4 py-4 text-left transition-transform hover:-translate-y-0.5 ${
											isActive
												? "border-[color:var(--sea-ink)] bg-white text-[color:var(--sea-ink)] shadow-[0_14px_34px_rgba(0,0,0,0.12)]"
												: "border-[color:var(--line)] bg-white/70 text-[color:var(--sea-ink-soft)] hover:border-[color:var(--sea-ink)] hover:bg-white"
										}`}
									>
										<span className="block text-base font-semibold">
											{channel}
										</span>
									</button>
								);
							})}
						</div>
					) : (
						<RelationshipStep
							googleConnection={googleConnection}
							isSaving={isSaving}
							onConnectGoogle={onConnectGoogle}
							onDisconnectGoogle={onDisconnectGoogle}
						/>
					)}

					<div className="flex flex-col gap-4 border-t border-[color:var(--line)] pt-5 sm:flex-row sm:items-center sm:justify-between">
						<div className="space-y-1">
							<p className="text-sm text-[color:var(--sea-ink-soft)]">
								{prompt}
							</p>
							{isSaving ? (
								<p className="text-sm text-[color:var(--sea-ink-soft)]">
									{savingLabel}
								</p>
							) : null}
							{error ? (
								<p className="text-sm text-red-600" role="alert">
									{error}
								</p>
							) : null}
						</div>
						<div className="flex items-center gap-3">
							{step === 1 ? (
								<>
									<button
										type="button"
										onClick={error && onRetry ? onRetry : onClose}
										disabled={isSaving}
										className="h-11 rounded-full border border-[color:var(--line)] bg-white/75 px-5 text-sm font-semibold text-[color:var(--sea-ink)] hover:bg-white disabled:cursor-not-allowed disabled:opacity-60"
									>
										{error ? "Retry" : "Skip for now"}
									</button>
									<button
										type="button"
										onClick={() => setStep(2)}
										disabled={isSaving}
										className="h-11 rounded-full bg-[color:var(--sea-ink)] px-5 text-sm font-semibold text-white shadow-[0_18px_36px_rgba(0,0,0,0.16)] hover:bg-[color:var(--lagoon-deep)] disabled:cursor-not-allowed disabled:opacity-60"
									>
										Next
									</button>
								</>
							) : (
								<>
									<button
										type="button"
										onClick={error && onRetry ? onRetry : onClose}
										disabled={isSaving}
										className="h-11 rounded-full border border-[color:var(--line)] bg-white/75 px-5 text-sm font-semibold text-[color:var(--sea-ink)] hover:bg-white disabled:cursor-not-allowed disabled:opacity-60"
									>
										{error ? "Retry" : "Skip for now"}
									</button>
									<button
										type="button"
										onClick={onClose}
										disabled={isSaving}
										className="h-11 rounded-full bg-[color:var(--sea-ink)] px-5 text-sm font-semibold text-white shadow-[0_18px_36px_rgba(0,0,0,0.16)] hover:bg-[color:var(--lagoon-deep)] disabled:cursor-not-allowed disabled:opacity-60"
									>
										Next
									</button>
								</>
							)}
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}

function RelationshipStep(props: {
	googleConnection: OnboardingModalProps["googleConnection"];
	isSaving: boolean;
	onConnectGoogle: () => void;
	onDisconnectGoogle?: () => void;
}) {
	const {
		googleConnection,
		isSaving,
		onConnectGoogle,
		onDisconnectGoogle,
	} = props;

	if (googleConnection?.connected) {
		return (
			<div className="rounded-[24px] border border-[color:var(--line)] bg-white/80 p-5 shadow-[0_14px_34px_rgba(0,0,0,0.06)]">
				<div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
					<div className="space-y-2">
						<p className="inline-flex w-fit rounded-full bg-[color:var(--mist)] px-3 py-1 text-xs font-semibold uppercase tracking-[0.12em] text-[color:var(--sea-ink)]">
							Google connected
						</p>
						<div>
							<p className="text-base font-semibold text-[color:var(--sea-ink)]">
								{googleConnection.email ?? "Your Gmail account is linked."}
							</p>
							<p className="mt-1 text-sm leading-6 text-[color:var(--sea-ink-soft)]">
								Yaro can now pull relationship context from Gmail. Disconnect if
								you want to switch accounts.
							</p>
						</div>
					</div>
					<button
						type="button"
						onClick={onDisconnectGoogle}
						disabled={isSaving || googleConnection.isDisconnecting}
						className="inline-flex h-11 items-center justify-center rounded-full border border-[color:var(--line)] bg-white px-5 text-sm font-semibold text-[color:var(--sea-ink)] hover:bg-[color:var(--mist)] disabled:cursor-not-allowed disabled:opacity-60"
					>
						{googleConnection.isDisconnecting
							? "Disconnecting..."
							: "Disconnect Google"}
					</button>
				</div>
			</div>
		);
	}

	return (
		<div className="flex flex-col items-stretch gap-3">
			<button
				type="button"
				onClick={onConnectGoogle}
				disabled={isSaving || googleConnection?.isLoading || !googleConnection?.configured}
				className="flex h-14 w-full items-center justify-center gap-3 rounded-[22px] border border-[color:var(--line)] bg-white px-5 text-base font-semibold text-[color:var(--sea-ink)] shadow-[0_14px_34px_rgba(0,0,0,0.08)] transition-transform hover:-translate-y-0.5 hover:bg-white disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
			>
				<svg
					className="h-5 w-5 shrink-0"
					viewBox="0 0 24 24"
					aria-hidden="true"
					focusable="false"
				>
					<path
						fill="#4285F4"
						d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
					/>
					<path
						fill="#34A853"
						d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
					/>
					<path
						fill="#FBBC05"
						d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
					/>
					<path
						fill="#EA4335"
						d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
					/>
				</svg>
				{googleConnection?.isLoading
					? "Checking Google connection..."
					: googleConnection?.configured
						? "Continue with Google"
						: "Google is not configured"}
			</button>
		</div>
	);
}

function getRelationshipPrompt(
	googleConnection: OnboardingModalProps["googleConnection"],
) {
	if (googleConnection?.isLoading) {
		return "Checking whether your Google account is already connected.";
	}

	if (googleConnection?.connected) {
		return googleConnection.email
			? `Connected as ${googleConnection.email}.`
			: "Your Google account is already connected.";
	}

	if (googleConnection?.configured === false) {
		return "Google OAuth still needs to be configured for this workspace.";
	}

	return "You can connect Google anytime from settings.";
}
