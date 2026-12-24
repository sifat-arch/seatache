import type { Metadata } from "next";
import { PaymentsList } from "@/components/payments/PaymentsList";
import { PageHeader } from "@/components/ui/PageHeader";

export const metadata: Metadata = {
	title: "All payments",
};

export default function AdminPaymentsPage() {
	return (
		<div>
			<PageHeader
				eyebrow="Admin"
				title="Payments & revenue"
				description="All Stripe payment records across every hostel, with status filters and total platform revenue."
			/>
			<PaymentsList endpoint="/admin/payments" scopeLabel="all hostels" />
		</div>
	);
}
