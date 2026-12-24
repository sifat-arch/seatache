import type { Metadata } from "next";
import { Suspense } from "react";
import { HostelDetailsClient } from "@/components/hostel/HostelDetailsClient";
import { Skeleton } from "@/components/ui/Skeleton";

export const metadata: Metadata = {
	title: "Hostel details",
	description:
		"View rooms, live seat availability, amenities, rules and student reviews before applying.",
};

function DetailsFallback() {
	return (
		<div className="container-page space-y-6 py-8">
			<Skeleton className="h-5 w-40" />
			<Skeleton className="aspect-[16/8] w-full rounded-2xl" />
			<div className="grid gap-6 lg:grid-cols-[1fr_340px]">
				<div className="space-y-4">
					<Skeleton className="h-8 w-2/3" />
					<Skeleton className="h-4 w-1/3" />
					<Skeleton className="h-24 w-full" />
					<Skeleton className="h-40 w-full rounded-2xl" />
				</div>
				<Skeleton className="h-72 w-full rounded-2xl" />
			</div>
		</div>
	);
}

export default async function HostelDetailsPage({
	params,
}: {
	params: Promise<{ id: string }>;
}) {
	const { id } = await params;
	return (
		<Suspense fallback={<DetailsFallback />}>
			<HostelDetailsClient hostelId={id} />
		</Suspense>
	);
}
