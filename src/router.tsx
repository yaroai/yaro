import { QueryClient } from "@tanstack/react-query";
import { createRouter as createTanStackRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

export function createRouter() {
	const queryClient = new QueryClient();
	const router = createTanStackRouter({
		routeTree,
		context: {
			queryClient,
		},
		scrollRestoration: true,
		defaultPreload: "intent",
		defaultPreloadStaleTime: 0,
	});

	return {
		queryClient,
		router,
	};
}

export type AppRouter = ReturnType<typeof createRouter>["router"];

declare module "@tanstack/react-router" {
	interface Register {
		router: AppRouter;
	}
}
