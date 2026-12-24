import { ShieldAlert } from "lucide-react";
import type { Metadata } from "next";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { StatusPageActions } from "@/components/layout/StatusPageActions";

export const metadata: Metadata = {
	title: "Access denied",
	description: "You do not have permission to view this page.",
};

export default function UnauthorizedPage() {
	return (
		<div className="flex min-h-screen flex-col bg-ink-50">
			<Navbar />
			<main className="flex flex-1 items-center justify-center px-4 py-16 sm:py-20">
				<div className="w-full max-w-lg text-center">
					<div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 ring-8 ring-rose-50/60">
						<ShieldAlert className="h-8 w-8" aria-hidden="true" />
					</div>
					<p className="mt-6 text-xs font-semibold uppercase tracking-[0.2em] text-rose-600">
						Error 403 · Unauthorized
					</p>
					<h1 className="mt-2 text-3xl font-bold tracking-tight text-ink-900 sm:text-4xl">
						You don&apos;t have access to this page
					</h1>
					<p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-ink-500">
						Your account does not have permission to open this section. Students,
						hostel managers and admins each have their own dashboard workspace,
						so this page may belong to a different role.
					</p>
					<div className="mt-7">
						<StatusPageActions context="unauthorized" />
					</div>
					<p className="mt-6 text-xs text-ink-400">
						If you believe you should have access, contact a SeatLagbe
						administrator.
					</p>
				</div>
			</main>
			<Footer />
		</div>
	);
}
