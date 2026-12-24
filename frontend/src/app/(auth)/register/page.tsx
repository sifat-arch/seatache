import type { Metadata } from "next";
import { Suspense } from "react";
import { RegisterForm } from "@/components/auth/RegisterForm";

export const metadata: Metadata = {
	title: "Create an account",
	description: "Create your SeatLagbe student account to apply for hostel seats.",
};

function AuthFallback() {
	return (
		<div className="space-y-4 py-4">
			<div className="h-8 w-56 animate-pulse rounded-lg bg-ink-200" />
			<div className="h-4 w-72 max-w-full animate-pulse rounded-lg bg-ink-100" />
			<div className="h-10 w-full animate-pulse rounded-xl bg-ink-100" />
			<div className="h-10 w-full animate-pulse rounded-xl bg-ink-100" />
			<div className="h-10 w-full animate-pulse rounded-xl bg-ink-100" />
			<div className="h-12 w-full animate-pulse rounded-xl bg-ink-200" />
		</div>
	);
}

export default function RegisterPage() {
	return (
		<Suspense fallback={<AuthFallback />}>
			<RegisterForm />
		</Suspense>
	);
}
