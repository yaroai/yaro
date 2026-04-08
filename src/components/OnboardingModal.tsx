import { useState } from "react";

type OnboardingModalProps = {
	isSaving?: boolean;
	error?: string | null;
	onClose: () => void;
	onContinue: () => void;
	onRetry?: () => void;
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
	isSaving = false,
	error = null,
	onClose,
	onContinue,
	onRetry,
}: OnboardingModalProps) {
	const [selectedChannel, setSelectedChannel] = useState<string | null>(null);
	const prompt = selectedChannel
		? `Selected: ${selectedChannel}`
		: "Pick the one that fits best.";

	return (
		<div
			className="fixed inset-0 z-40 flex items-center justify-center p-4 sm:p-6"
			role="dialog"
			aria-modal="true"
			aria-labelledby="onboarding-title"
		>
			<div className="absolute inset-0 bg-[rgba(15,30,34,0.24)] backdrop-blur-md" />
			<div className="relative w-full max-w-2xl overflow-hidden rounded-[32px] border border-[color:var(--line)] bg-[color:var(--surface-strong)] shadow-[0_32px_90px_rgba(17,44,42,0.22)]">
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
								One quick question before you jump in.
							</h2>
							<p className="max-w-xl text-sm leading-6 text-[color:var(--sea-ink-soft)] sm:text-base">
								How did you hear about us?
							</p>
						</div>
					</div>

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
											? "border-[color:var(--lagoon-deep)] bg-white text-[color:var(--sea-ink)] shadow-[0_14px_34px_rgba(50,143,151,0.16)]"
											: "border-[color:var(--line)] bg-white/70 text-[color:var(--sea-ink-soft)] hover:border-[color:var(--lagoon-deep)] hover:bg-white"
									}`}
								>
									<span className="block text-base font-semibold">
										{channel}
									</span>
								</button>
							);
						})}
					</div>

					<div className="flex flex-col gap-4 border-t border-[color:var(--line)] pt-5 sm:flex-row sm:items-center sm:justify-between">
						<div className="space-y-1">
							<p className="text-sm text-[color:var(--sea-ink-soft)]">
								{prompt}
							</p>
							{isSaving ? (
								<p className="text-sm text-[color:var(--sea-ink-soft)]">
									Saving your onboarding state...
								</p>
							) : null}
							{error ? (
								<p className="text-sm text-red-600" role="alert">
									{error}
								</p>
							) : null}
						</div>
						<div className="flex items-center gap-3">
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
								onClick={onContinue}
								disabled={isSaving}
								className="h-11 rounded-full bg-[color:var(--sea-ink)] px-5 text-sm font-semibold text-white shadow-[0_18px_36px_rgba(23,58,64,0.18)] hover:bg-[color:var(--lagoon-deep)] disabled:cursor-not-allowed disabled:opacity-60"
							>
								Continue
							</button>
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}
