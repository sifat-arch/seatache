import type { Metadata } from "next";
import { Suspense } from "react";
import { ApplicationsInbox } from "@/components/booking/ApplicationsInbox";
import { PageHeader } from "@/components/ui/PageHeader";
import { ListSkeleton } from "@/components/ui/Skeleton";

export const metadata: Metadata = {
	title: "All bookings",
};

export default function AdminBookingsPage() {
	return (
		<div>
			<PageHeader
				eyebrow="Admin"
				title="All bookings"
				description="Every booking on the platform. As an admin you can perform the same transitions as a hostel manager."
			/>
			<Suspense fallback={<ListSkeleton rows={4} />}>
				<ApplicationsInbox
					endpoint="/admin/bookings"
					description="Approve pending applications to reserve the seat for 24 hours, reject with a reason, or mark PAID bookings as completed when the student checks out. Approving one application automatically rejects other pending applications for the same seat."
				/>
			</Suspense>
		</div>
	);
}
