export const GMAIL_PROVIDER_ID = "google_gmail_connector";

export const GMAIL_SCOPES = [
	"openid",
	"email",
	"profile",
	"https://www.googleapis.com/auth/gmail.readonly",
] as const;

function readTrimmedEnvValue(name: string) {
	const value = process.env[name]?.trim();
	return value ? value : null;
}

export function getGoogleGmailOAuthConfig() {
	const clientId = readTrimmedEnvValue("GOOGLE_CLIENT_ID");
	const clientSecret = readTrimmedEnvValue("GOOGLE_CLIENT_SECRET");

	if (!clientId || !clientSecret) {
		return null;
	}

	return {
		clientId,
		clientSecret,
	};
}

export function isGoogleGmailConfigured() {
	return getGoogleGmailOAuthConfig() !== null;
}
