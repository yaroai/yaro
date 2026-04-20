import { createFileRoute } from "@tanstack/react-router";
import LegalDocument from "#/components/LegalDocument";

export const Route = createFileRoute("/privacy")({
	component: PrivacyPage,
});

const privacySections = [
	{
		heading: "1. Overview",
		paragraphs: [
			"[Explain what Yaro does, who this policy applies to, and which company or individual operates the service.]",
			"[Replace each bracketed section on this page with your final privacy language before relying on it in production.]",
		],
	},
	{
		heading: "2. Information We Collect",
		paragraphs: [
			"[Describe the categories of personal information, product data, and technical data you collect.]",
		],
		items: [
			"[Account details such as name, email address, phone number, and profile information.]",
			"[Content and records users create, upload, send, receive, or store in Yaro.]",
			"[Technical data such as device type, browser, IP address, cookies, and usage logs.]",
		],
	},
	{
		heading: "3. How We Use Information",
		paragraphs: [
			"[Explain why you use personal information and the legal or business basis for doing so.]",
		],
		items: [
			"[To provide, secure, maintain, and improve Yaro.]",
			"[To authenticate users and support connected services such as Google.]",
			"[To communicate with users, respond to support requests, and send product updates.]",
			"[To comply with legal obligations and prevent abuse, fraud, or misuse.]",
		],
	},
	{
		heading: "4. Sharing and Disclosure",
		paragraphs: [
			"[List the third parties or categories of recipients that may receive user data.]",
		],
		items: [
			"[Service providers that host infrastructure, authentication, analytics, messaging, or support tooling.]",
			"[Integration partners that a user explicitly connects to Yaro, such as Google.]",
			"[Law enforcement, regulators, or other parties when disclosure is legally required.]",
		],
	},
	{
		heading: "5. Data Retention",
		paragraphs: [
			"[State how long you keep account data, logs, backups, and connected-service data, and what happens when an account is deleted.]",
		],
	},
	{
		heading: "6. User Choices and Rights",
		paragraphs: [
			"[Explain how users can access, update, export, or delete their information and how privacy requests should be submitted.]",
		],
	},
	{
		heading: "7. Contact Information",
		paragraphs: [
			"[Add your company name, mailing address if required, and the best privacy contact email.]",
		],
	},
] as const;

function PrivacyPage() {
	return (
		<LegalDocument
			title="Privacy Policy"
			summary="This is a public placeholder privacy policy page for Yaro. Replace the bracketed sections with your actual privacy terms so the page is ready for users and Google OAuth review."
			lastUpdated="[Add date]"
			sections={[...privacySections]}
		/>
	);
}
