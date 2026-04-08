import type { QueryClient } from "@tanstack/react-query";
import {
	createRootRouteWithContext,
	Outlet,
	useNavigate,
	useRouterState,
} from "@tanstack/react-router";
import { useCallback, useState } from "react";
import OnboardingModal from "#/components/OnboardingModal";
import { authClient } from "#/lib/auth-client";
import Header from "../components/Header";

interface MyRouterContext {
	queryClient: QueryClient;
}

export const Route = createRootRouteWithContext<MyRouterContext>()({
	component: RootLayout,
});

function RootLayout() {
	const pathname = useRouterState({
		select: (state) => state.location.pathname,
	});
	const { data: session, isPending, refetch } = authClient.useSession();
	const userId = session?.user.id ?? null;
	const hasSeenOnboarding = session?.user.hasSeenOnboarding;
	const shouldShowOnboarding =
		!isPending &&
		pathname !== "/sign-in" &&
		Boolean(userId) &&
		hasSeenOnboarding !== true;
	const [activeOnboardingUserId, setActiveOnboardingUserId] = useState<
		string | null
	>(null);
	const onboardingScopeUserId = pathname === "/sign-in" ? null : userId;
	const refetchSession = useCallback(
		() =>
			refetch({
				query: {
					disableCookieCache: true,
				},
			}),
		[refetch],
	);

	// Keep the modal aligned with auth/route identity without a reset effect.
	if (onboardingScopeUserId !== activeOnboardingUserId) {
		if (!onboardingScopeUserId) {
			setActiveOnboardingUserId(null);
		} else if (shouldShowOnboarding) {
			setActiveOnboardingUserId(onboardingScopeUserId);
		} else if (activeOnboardingUserId !== null) {
			setActiveOnboardingUserId(null);
		}
	}

	return (
		<>
			<Header />
			<Outlet />
			{activeOnboardingUserId ? (
				<OnboardingFlow
					key={activeOnboardingUserId}
					onClose={() => {
						setActiveOnboardingUserId(null);
					}}
					refetchSession={refetchSession}
				/>
			) : null}
		</>
	);
}

type OnboardingFlowProps = {
	onClose: () => void;
	refetchSession: () => Promise<unknown>;
};

function OnboardingFlow({ onClose, refetchSession }: OnboardingFlowProps) {
	const navigate = useNavigate();
	const [isSavingOnboarding, setIsSavingOnboarding] = useState(false);
	const [onboardingError, setOnboardingError] = useState<string | null>(null);

	const markOnboardingSeen = useCallback(async () => {
		if (isSavingOnboarding) {
			return;
		}

		setIsSavingOnboarding(true);
		setOnboardingError(null);

		try {
			const response = await fetch("/api/auth/update-user", {
				method: "POST",
				headers: {
					"content-type": "application/json",
				},
				credentials: "same-origin",
				body: JSON.stringify({
					hasSeenOnboarding: true,
				}),
			});

			if (!response.ok) {
				let message = "We couldn't save your onboarding state.";

				try {
					const payload = (await response.json()) as {
						message?: string;
					};
					message = payload.message ?? message;
				} catch {
					// Ignore invalid JSON and fall back to the generic message.
				}

				setOnboardingError(message);
				return;
			}

			await refetchSession();
			onClose();
			await navigate({ to: "/home", replace: true });
		} finally {
			setIsSavingOnboarding(false);
		}
	}, [isSavingOnboarding, navigate, onClose, refetchSession]);

	return (
		<OnboardingModal
			isSaving={isSavingOnboarding}
			error={onboardingError}
			onClose={() => {
				void markOnboardingSeen();
			}}
			onContinue={() => {
				void markOnboardingSeen();
			}}
			onRetry={() => {
				void markOnboardingSeen();
			}}
		/>
	);
}
