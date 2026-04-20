import {
	type QueryClient,
	useMutation,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";
import {
	createRootRouteWithContext,
	Outlet,
	useNavigate,
	useRouterState,
} from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import OnboardingModal from "#/components/OnboardingModal";
import { authClient } from "#/lib/auth-client";
import {
	disconnectGmail,
	type GmailSyncOverview,
	gmailStatusQueryKey,
	gmailStatusQueryOptions,
	optimisticGmailSyncOverview,
	runGmailSync,
	shouldStartOnboardingGmailSync,
	startGmailConnect,
} from "#/lib/gmail";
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
	const locationSearch = useRouterState({
		select: (state) => state.location.search as Record<string, unknown>,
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
					key={`${activeOnboardingUserId}:${String(locationSearch.onboardingStep ?? "")}:${String(locationSearch.gmail ?? "")}`}
					initialStep={
						locationSearch.onboardingStep === "relationships" ||
						locationSearch.gmail === "error"
							? 2
							: 1
					}
					gmailConnectError={locationSearch.gmail === "error"}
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
	initialStep: 1 | 2;
	gmailConnectError: boolean;
	onClose: () => void;
	refetchSession: () => Promise<unknown>;
};

function OnboardingFlow({
	initialStep,
	gmailConnectError,
	onClose,
	refetchSession,
}: OnboardingFlowProps) {
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const [isConnectingGmail, setIsConnectingGmail] = useState(false);
	const [isSavingOnboarding, setIsSavingOnboarding] = useState(false);
	const [onboardingError, setOnboardingError] = useState<string | null>(null);
	const { data: gmailStatus, isLoading: isLoadingGmailStatus } = useQuery(
		gmailStatusQueryOptions(),
	);
	const disconnectMutation = useMutation({
		mutationFn: disconnectGmail,
		onSuccess: async () => {
			setOnboardingError(null);
			await queryClient.invalidateQueries({
				queryKey: gmailStatusQueryKey,
			});
		},
		onError: (error) => {
			setOnboardingError(
				error instanceof Error
					? error.message
					: "We couldn't disconnect Gmail.",
			);
		},
	});
	const isBusy =
		isSavingOnboarding || isConnectingGmail || disconnectMutation.isPending;
	const triggerOnboardingGmailSync = useCallback(() => {
		const currentStatus =
			queryClient.getQueryData<GmailSyncOverview>(gmailStatusQueryKey) ??
			gmailStatus;

		if (!shouldStartOnboardingGmailSync(currentStatus)) {
			return;
		}

		queryClient.setQueryData<GmailSyncOverview>(
			gmailStatusQueryKey,
			(cachedStatus) => {
				if (cachedStatus) {
					return optimisticGmailSyncOverview(cachedStatus);
				}

				return currentStatus
					? optimisticGmailSyncOverview(currentStatus)
					: currentStatus;
			},
		);

		void runGmailSync({
			keepalive: true,
			reason: "onboarding",
		}).finally(() => {
			void queryClient.invalidateQueries({
				queryKey: gmailStatusQueryKey,
			});
		});
	}, [gmailStatus, queryClient]);

	const markOnboardingSeen = useCallback(async () => {
		if (isBusy) {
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

			triggerOnboardingGmailSync();
			await refetchSession();
			onClose();
			await navigate({ to: "/home", replace: true });
		} finally {
			setIsSavingOnboarding(false);
		}
	}, [isBusy, navigate, onClose, refetchSession, triggerOnboardingGmailSync]);

	const connectGmailDuringOnboarding = useCallback(async () => {
		if (isBusy) {
			return;
		}

		setIsConnectingGmail(true);
		setOnboardingError(null);

		try {
			const callbackURL = new URL(
				"/home?onboardingStep=relationships",
				window.location.origin,
			).toString();
			const errorCallbackURL = new URL(
				"/home?onboardingStep=relationships&gmail=error",
				window.location.origin,
			).toString();

			const payload = await startGmailConnect({
				callbackURL,
				errorCallbackURL,
			});
			if (!payload.url) {
				setOnboardingError("Gmail sign-in did not return a redirect URL.");
				return;
			}

			window.location.assign(payload.url);
		} finally {
			setIsConnectingGmail(false);
		}
	}, [isBusy]);

	useEffect(() => {
		if (!gmailConnectError) {
			return;
		}

		setOnboardingError("Gmail connection failed. Try again or skip for now.");
	}, [gmailConnectError]);

	return (
		<OnboardingModal
			initialStep={initialStep}
			isSaving={isBusy}
			error={onboardingError}
			savingLabel={
				isConnectingGmail
					? "Redirecting you to Google..."
					: disconnectMutation.isPending
						? "Disconnecting Google..."
						: "Saving your onboarding state..."
			}
			googleConnection={{
				configured: gmailStatus?.configured ?? true,
				connected: gmailStatus?.connected ?? false,
				email: gmailStatus?.googleEmail ?? null,
				isDisconnecting: disconnectMutation.isPending,
				isLoading: isLoadingGmailStatus,
			}}
			onClose={() => {
				void markOnboardingSeen();
			}}
			onConnectGoogle={() => {
				void connectGmailDuringOnboarding();
			}}
			onDisconnectGoogle={() => {
				void disconnectMutation.mutateAsync();
			}}
			onRetry={() => {
				void connectGmailDuringOnboarding();
			}}
		/>
	);
}
