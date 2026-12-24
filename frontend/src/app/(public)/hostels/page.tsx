import type { Metadata } from "next";
import { Suspense } from "react";
import { HostelsBrowser } from "@/components/hostel/HostelsBrowser";
import { HostelCardSkeleton } from "@/components/ui/Skeleton";

export const metadata: Metadata = {
	title: "Find a hostel",
	description:
		"Search verified student hostels by city, area, price, gender type and amenities with live seat availability.",
};

function HostelsFallback() {
	return (
		<div className="min-h-screen bg-[#151412] py-10">
			<div className="container-page">
				<div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
					{Array.from({ length: 6 }).map((_, index) => (
						<HostelCardSkeleton key={index} />
					))}
				</div>
			</div>
		</div>
	);
}

export default function HostelsPage() {
	return (
		<Suspense fallback={<HostelsFallback />}>
			<HostelsBrowser />
		</Suspense>
	);
}
