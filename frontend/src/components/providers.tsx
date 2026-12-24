"use client";

import { GoogleOAuthProvider } from "@react-oauth/google";
import type { ReactNode } from "react";
import { Toaster } from "sonner";
import { AuthProvider } from "@/context/AuthContext";
import { GOOGLE_CLIENT_ID, isGoogleLoginEnabled } from "@/lib/google";

export function Providers({ children }: { children: ReactNode }) {
	const content = (
		<AuthProvider>
			{children}
			<Toaster
				position="top-right"
				richColors
				closeButton
				toastOptions={{ duration: 4000 }}
			/>
		</AuthProvider>
	);

	if (isGoogleLoginEnabled) {
		return (
			<GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
				{content}
			</GoogleOAuthProvider>
		);
	}

	return content;
}
