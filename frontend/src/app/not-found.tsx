import { Compass } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { StatusPageActions } from "@/components/layout/StatusPageActions";

export const metadata: Metadata = {
	title: "Page not found",
	description: "The page you are looking for could not be found.",
};

export default function NotFound() {
	return (
		<div className="flex min-h-screen flex-col bg-ink-50">
			<Navbar />
			<main className="flex flex-1 items-center justify-center px-4 py-16 sm:py-20">
				<div className="w-full max-w-lg text-center">
					<p className="select-none text-7xl font-black tracking-tight text-brand-700/90 sm:text-8xl">
						404
					</p>
					<div className="mx-auto mt-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-700 ring-8 ring-brand-50/60">
						<Compass className="h-7 w-7" aria-hidden="true" />
					</div>
					<p className="mt-6 text-xs font-semibold uppercase tracking-[0.2em] text-brand-700">
						Page not found
					</p>
					<h1 className="mt-2 text-3xl font-bold tracking-tight text-ink-900 sm:text-4xl">
						We couldn&apos;t find that page
					</h1>
					<p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-ink-500">
						The page may have been moved or removed, or the link might be
						misspelled. Let&apos;s get you back to finding your next seat.
					</p>
					<div className="mt-7">
						<StatusPageActions context="not-found" />
					</div>
					<p className="mt-6 text-xs text-ink-400">
						Looking for a specific hostel?{" "}
						<Link
							href="/hostels"
							className="font-semibold text-brand-700 hover:text-brand-800"
						>
							Search all hostels
						</Link>
					</p>
				</div>
			</main>
			<Footer />
		</div>
	);
}
