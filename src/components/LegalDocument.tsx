import { Link } from "@tanstack/react-router";

type LegalSection = {
	heading: string;
	paragraphs: string[];
	items?: string[];
};

type LegalDocumentProps = {
	title: string;
	summary: string;
	lastUpdated: string;
	sections: LegalSection[];
};

export default function LegalDocument({
	title,
	summary,
	lastUpdated,
	sections,
}: LegalDocumentProps) {
	return (
		<main className="min-h-[calc(100vh-3.25rem)] bg-neutral-50 px-4 py-10 sm:px-6 lg:px-8">
			<div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
				<nav
					aria-label="Legal page links"
					className="flex flex-wrap items-center gap-3 text-sm text-neutral-600"
				>
					<Link
						to="/sign-in"
						className="rounded-full border border-neutral-200 bg-white px-3 py-1.5 text-neutral-700 no-underline hover:border-neutral-300 hover:bg-neutral-100 hover:text-neutral-950"
					>
						Open app
					</Link>
					<Link
						to="/privacy"
						className="text-neutral-600 no-underline hover:text-neutral-950"
					>
						Privacy Policy
					</Link>
					<span aria-hidden className="text-neutral-300">
						/
					</span>
					<Link
						to="/terms"
						className="text-neutral-600 no-underline hover:text-neutral-950"
					>
						Terms of Service
					</Link>
				</nav>

				<article className="overflow-hidden rounded-[2rem] border border-neutral-200 bg-white shadow-sm">
					<div className="border-b border-neutral-200 bg-[radial-gradient(circle_at_top_left,_rgba(0,0,0,0.05),_transparent_48%),linear-gradient(180deg,_#fafafa,_#ffffff)] px-6 py-8 sm:px-10 sm:py-10">
						<p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500">
							Public legal page
						</p>
						<h1 className="display-title text-4xl text-neutral-950 sm:text-5xl">
							{title}
						</h1>
						<p className="mt-4 max-w-2xl text-sm leading-7 text-neutral-600 sm:text-base">
							{summary}
						</p>
						<div className="mt-5 inline-flex rounded-full border border-neutral-200 bg-white px-3 py-1 text-xs font-medium uppercase tracking-[0.14em] text-neutral-500">
							Last updated: {lastUpdated}
						</div>
					</div>

					<div className="px-6 py-8 sm:px-10 sm:py-10">
						<div className="prose prose-neutral max-w-none">
							{sections.map((section) => (
								<section key={section.heading}>
									<h2>{section.heading}</h2>
									{section.paragraphs.map((paragraph) => (
										<p key={paragraph}>{paragraph}</p>
									))}
									{section.items?.length ? (
										<ul>
											{section.items.map((item) => (
												<li key={item}>{item}</li>
											))}
										</ul>
									) : null}
								</section>
							))}
						</div>
					</div>
				</article>
			</div>
		</main>
	);
}
