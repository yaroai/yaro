import { Link } from "@tanstack/react-router";
import BetterAuthHeader from "../integrations/better-auth/header-user.tsx";

export default function Header() {
	return (
		<header className="sticky top-0 z-50 border-b border-neutral-200 bg-white/95 px-4 py-3 backdrop-blur">
			<div className="flex items-center justify-between">
				<Link
					to="/"
					className="text-base font-semibold tracking-[0.16em] text-neutral-900 no-underline uppercase"
				>
					Yaro
				</Link>
				<BetterAuthHeader />
			</div>
		</header>
	);
}
