import type { Metadata } from "next";
import { Suspense } from "react";
import { ApplicationsInbox } from "@/components/booking/ApplicationsInbox";
import { PageHeader } from "@/components/ui/PageHeader";
import { ListSkeleton } from "@/components/ui/Skeleton";

export const metadata: Metadata = {
	title: "Applications inbox",
};

export default function ManagerBookingsPage() {
	return (
		<div>
			<PageHeader
				eyebrow="Manager"
				title="Applications inbox"
				description="Review student applications for your hostels. Approve to reserve the seat for 24 hours, reject with a reason, or mark paid bookings completed at checkout."
			/>
			<Suspense fallback={<ListSkeleton rows={4} />}>
				<ApplicationsInbox
					endpoint="/bookings/manager"
					description="Approving an application reserves the seat and starts a 24-hour payment window. Other pending applications for the same seat are rejected automatically. Mark a PAID booking as completed when the student checks out to free the seat."
				/>
			</Suspense>
		</div>
	);
}
