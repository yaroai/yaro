import { createFileRoute } from "@tanstack/react-router";
import LegalDocument from "#/components/LegalDocument";

export const Route = createFileRoute("/terms")({
	component: TermsPage,
});

const termsSections = [
	{
		heading: "1. Acceptance of Terms",
		paragraphs: [
			"[State that by accessing or using Yaro, the user agrees to these Terms of Service.]",
		],
	},
	{
		heading: "2. Eligibility and Accounts",
		paragraphs: [
			"[Describe who may use the product, account registration requirements, and user responsibility for account security.]",
		],
	},
	{
		heading: "3. Your Use of the Service",
		paragraphs: [
			"[Explain the intended use of Yaro and any important product-specific limitations.]",
		],
		items: [
			"[Users must provide accurate information and keep credentials secure.]",
			"[Users may not misuse the service, interfere with normal operation, or violate applicable law.]",
			"[Users are responsible for content they submit and for the permissions they grant to connected accounts.]",
		],
	},
	{
		heading: "4. Third-Party Services",
		paragraphs: [
			"[Explain that Yaro may rely on third-party platforms such as Google and that those services are governed by their own terms and policies.]",
		],
	},
	{
		heading: "5. Intellectual Property",
		paragraphs: [
			"[Clarify ownership of the Yaro service, software, branding, and any user-provided content.]",
		],
	},
	{
		heading: "6. Disclaimers and Limitation of Liability",
		paragraphs: [
			"[Insert the warranty disclaimer and liability limitations appropriate for your business and jurisdiction.]",
		],
	},
	{
		heading: "7. Termination",
		paragraphs: [
			"[Describe when you may suspend or terminate access and what happens to user data or access after termination.]",
		],
	},
	{
		heading: "8. Contact Information",
		paragraphs: [
			"[Add the legal contact email or mailing address users should use for questions about these terms.]",
		],
	},
] as const;

function TermsPage() {
	return (
		<LegalDocument
			title="Terms of Service"
			summary="This is a public placeholder terms page for Yaro. Replace the bracketed sections with your final legal language before treating this page as your production Terms of Service."
			lastUpdated="[Add date]"
			sections={[...termsSections]}
		/>
	);
}
