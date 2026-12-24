import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminHostelsClient } from "@/components/admin/AdminHostelsClient";
import { PageHeader } from "@/components/ui/PageHeader";
import { ListSkeleton } from "@/components/ui/Skeleton";

export const metadata: Metadata = {
	title: "Hostel management",
};

export default function AdminHostelsPage() {
	return (
		<div>
			<PageHeader
				eyebrow="Admin"
				title="Hostel management"
				description="Review and approve new listings, reject unsuitable ones, feature the best hostels, deactivate listings and delete empty ones."
			/>
			<Suspense fallback={<ListSkeleton rows={4} />}>
				<AdminHostelsClient />
			</Suspense>
		</div>
	);
}
