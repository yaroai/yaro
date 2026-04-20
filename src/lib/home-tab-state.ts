export type HomeTabVisualState = "active" | "inactive" | "pending";

type HomeTabStateOptions = {
	pendingPathname: string;
	resolvedPathname?: string;
	routerStatus: "idle" | "pending";
	tabPathname: string;
};

export function getHomeTabVisualState({
	pendingPathname,
	resolvedPathname,
	routerStatus,
	tabPathname,
}: HomeTabStateOptions): HomeTabVisualState {
	const normalizedPendingPathname = normalizeRoutePathname(pendingPathname);
	const normalizedResolvedPathname = normalizeRoutePathname(
		resolvedPathname ?? pendingPathname,
	);
	const normalizedTabPathname = normalizeRoutePathname(tabPathname);

	if (normalizedResolvedPathname === normalizedTabPathname) {
		return "active";
	}

	if (
		routerStatus === "pending" &&
		normalizedPendingPathname === normalizedTabPathname
	) {
		return "pending";
	}

	return "inactive";
}

export function normalizeRoutePathname(pathname: string) {
	if (pathname.length > 1 && pathname.endsWith("/")) {
		return pathname.slice(0, -1);
	}

	return pathname;
}
