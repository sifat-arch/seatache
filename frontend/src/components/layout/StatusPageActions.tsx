"use client";

import { ArrowRight, LogIn } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { useAuth } from "@/context/AuthContext";
import { getDashboardPath } from "@/lib/constants";

export function StatusPageActions({
	context,
}: {
	context: "unauthorized" | "not-found";
}) {
	const { user, loading } = useAuth();

	if (loading) {
		return (
			<div
				className="mx-auto h-12 w-56 animate-pulse rounded-xl bg-ink-100"
				aria-hidden="true"
			/>
		);
	}

	if (context === "unauthorized") {
		return (
			<div className="flex flex-col justify-center gap-2 sm:flex-row">
				{user ? (
					<ButtonLink href={getDashboardPath(user.role)} size="lg">
						Go to my dashboard
						<ArrowRight className="h-4 w-4" />
					</ButtonLink>
				) : (
					<ButtonLink href="/login" size="lg">
						<LogIn className="h-4 w-4" />
						Sign in
					</ButtonLink>
				)}
				<ButtonLink href="/" variant="outline" size="lg">
					Back to home
				</ButtonLink>
			</div>
		);
	}

	return (
		<div className="flex flex-col flex-wrap justify-center gap-2 sm:flex-row">
			<ButtonLink href="/" size="lg">
				Back to home
			</ButtonLink>
			<ButtonLink href="/hostels" variant="outline" size="lg">
				Browse hostels
			</ButtonLink>
			{user ? (
				<ButtonLink
					href={getDashboardPath(user.role)}
					variant="ghost"
					size="lg"
				>
					Go to my dashboard
					<ArrowRight className="h-4 w-4" />
				</ButtonLink>
			) : null}
		</div>
	);
}
