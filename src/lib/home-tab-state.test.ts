import { describe, expect, it } from "vitest";
import {
	getHomeTabVisualState,
	normalizeRoutePathname,
} from "#/lib/home-tab-state";

describe("normalizeRoutePathname", () => {
	it("keeps the root path intact", () => {
		expect(normalizeRoutePathname("/")).toBe("/");
	});

	it("trims trailing slashes from route paths", () => {
		expect(normalizeRoutePathname("/home/")).toBe("/home");
	});
});

describe("getHomeTabVisualState", () => {
	it("marks the committed tab as active", () => {
		expect(
			getHomeTabVisualState({
				pendingPathname: "/home/messages",
				resolvedPathname: "/home/messages",
				routerStatus: "idle",
				tabPathname: "/home/messages",
			}),
		).toBe("active");
	});

	it("keeps the current tab active until the next tab resolves", () => {
		expect(
			getHomeTabVisualState({
				pendingPathname: "/home/messages",
				resolvedPathname: "/home/emails",
				routerStatus: "pending",
				tabPathname: "/home/emails",
			}),
		).toBe("active");
	});

	it("marks the next tab as pending while the outlet is resolving", () => {
		expect(
			getHomeTabVisualState({
				pendingPathname: "/home/messages",
				resolvedPathname: "/home/emails",
				routerStatus: "pending",
				tabPathname: "/home/messages",
			}),
		).toBe("pending");
	});

	it("does not leave tabs stuck in pending after the route resolves", () => {
		expect(
			getHomeTabVisualState({
				pendingPathname: "/home/messages",
				resolvedPathname: "/home/messages",
				routerStatus: "pending",
				tabPathname: "/home/messages",
			}),
		).toBe("active");
	});
});
