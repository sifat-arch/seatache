const rawClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim() ?? "";

export const GOOGLE_CLIENT_ID =
	rawClientId && !rawClientId.startsWith("your-google-client-id")
		? rawClientId
		: "";

export const isGoogleLoginEnabled = Boolean(GOOGLE_CLIENT_ID);
