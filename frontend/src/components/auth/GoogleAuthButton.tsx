"use client";

import { GoogleLogin, type CredentialResponse } from "@react-oauth/google";
import { Loader2 } from "lucide-react";
import { isGoogleLoginEnabled } from "@/lib/google";

export function GoogleAuthButton({
	onCredential,
	onError,
	disabled = false,
	loading = false,
	label = "Continue with Google",
}: {
	onCredential: (credential: string) => void;
	onError: (message: string) => void;
	disabled?: boolean;
	loading?: boolean;
	label?: string;
}) {
	if (!isGoogleLoginEnabled) {
		return (
			<div className="space-y-1.5">
				<button
					type="button"
					disabled
					title="Google login is not configured. Set NEXT_PUBLIC_GOOGLE_CLIENT_ID to enable it."
					className="flex h-10 w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl border border-ink-200 bg-ink-50 px-4 text-sm font-medium text-ink-400"
				>
					<svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
						<path
							fill="currentColor"
							d="M21.35 11.1h-9.17v2.92h5.3c-.23 1.5-1.7 4.4-5.3 4.4a5.9 5.9 0 0 1 0-11.8c1.69 0 2.83.72 3.48 1.34l2.37-2.28C16.45 4.16 14.45 3.3 12.18 3.3a8.7 8.7 0 0 0 0 17.4c5.02 0 8.35-3.53 8.35-8.5 0-.57-.06-1.01-.15-1.44Z"
						/>
					</svg>
					{label}
				</button>
				<p className="text-center text-[11px] text-ink-400">
					Google sign-in is disabled until a client ID is configured.
				</p>
			</div>
		);
	}

	if (loading) {
		return (
			<button
				type="button"
				disabled
				className="flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-ink-200 bg-ink-50 px-4 text-sm font-medium text-ink-500"
			>
				<Loader2 className="h-4 w-4 animate-spin" />
				Signing in with Google…
			</button>
		);
	}

	return (
		<div className="flex w-full justify-center overflow-hidden rounded-xl [&>div]:w-full [&_iframe]:!mx-auto">
			<GoogleLogin
				onSuccess={(response: CredentialResponse) => {
					if (response.credential) {
						onCredential(response.credential);
					} else {
						onError("Google did not return a credential. Please try again.");
					}
				}}
				onError={() => onError("Google sign-in was cancelled or failed.")}
				theme="outline"
				size="large"
				shape="pill"
				text="continue_with"
				width={380}
			/>
		</div>
	);
}

export function AuthDivider() {
	return (
		<div className="my-5 flex items-center gap-3">
			<span className="h-px flex-1 bg-ink-200" />
			<span className="text-xs font-medium uppercase tracking-wide text-ink-400">
				or
			</span>
			<span className="h-px flex-1 bg-ink-200" />
		</div>
	);
}
