import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = {
	title: "Log in",
	description: "Log in to your SeatLagbe account.",
};

function AuthFallback() {
	return (
		<div className="space-y-4 py-4">
			<div className="h-8 w-48 animate-pulse rounded-lg bg-ink-200" />
			<div className="h-4 w-72 max-w-full animate-pulse rounded-lg bg-ink-100" />
			<div className="h-10 w-full animate-pulse rounded-xl bg-ink-100" />
			<div className="h-10 w-full animate-pulse rounded-xl bg-ink-100" />
			<div className="h-12 w-full animate-pulse rounded-xl bg-ink-200" />
		</div>
	);
}

export default function LoginPage() {
	return (
		<Suspense fallback={<AuthFallback />}>
			<LoginForm />
		</Suspense>
	);
}
