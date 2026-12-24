"use client";

import { ArrowRight, Building2 } from "lucide-react";
import Link from "next/link";
import { HostelCard } from "@/components/hostel/HostelCard";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { HostelCardSkeleton } from "@/components/ui/Skeleton";
import { useFetch } from "@/hooks/useFetch";
import type { HostelSummary } from "@/types";

export function FeaturedHostels() {
	const { data, loading, error, refetch } = useFetch<HostelSummary[]>(
		"/hostels/featured",
	);

	return (
		<section className="luxury-section py-16 sm:py-20">
			<div className="container-page">
				<div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
					<div>
						<p className="eyebrow">Hand-picked stays</p>
						<h2 className="mt-2 font-serif text-3xl font-medium tracking-tight text-white sm:text-4xl">
							Featured hostels students love
						</h2>
						<p className="mt-2 max-w-xl text-sm leading-relaxed text-white/60 sm:text-base">
							Verified listings with transparent rent and live seat availability,
							chosen by our team for their location, facilities and reviews.
						</p>
					</div>
					<ButtonLink href="/hostels" variant="outline" size="sm" className="shrink-0">
						View all hostels
						<ArrowRight className="h-3.5 w-3.5" />
					</ButtonLink>
				</div>

				<div className="mt-8">
					{loading ? (
						<div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
							{Array.from({ length: 3 }).map((_, index) => (
								<HostelCardSkeleton key={index} />
							))}
						</div>
					) : error ? (
						<ErrorState
							title="Could not load featured hostels"
							message={error}
							onRetry={() => void refetch()}
						/>
					) : !data || data.length === 0 ? (
						<EmptyState
							icon={Building2}
							title="No featured hostels yet"
							description="Our team is still reviewing listings. Browse all verified hostels in the meantime."
							action={
								<ButtonLink href="/hostels" variant="primary" size="sm">
									Browse hostels
								</ButtonLink>
							}
						/>
					) : (
						<>
							<div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
								{data.slice(0, 6).map((hostel) => (
									<HostelCard key={hostel.id} hostel={hostel} />
								))}
							</div>
							<div className="mt-8 text-center sm:hidden">
								<Link
									href="/hostels"
									className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-800"
								>
									View all hostels
									<ArrowRight className="h-4 w-4" />
								</Link>
							</div>
						</>
					)}
				</div>
			</div>
		</section>
	);
}
