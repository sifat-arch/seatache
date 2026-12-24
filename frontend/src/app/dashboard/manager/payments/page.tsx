import type { Metadata } from "next";
import { PaymentsList } from "@/components/payments/PaymentsList";
import { PageHeader } from "@/components/ui/PageHeader";

export const metadata: Metadata = {
	title: "Payments",
};

export default function ManagerPaymentsPage() {
	return (
		<div>
			<PageHeader
				eyebrow="Manager"
				title="Payments"
				description="All Stripe payments for your hostels, including pending, successful and failed attempts, plus your total earnings."
			/>
			<PaymentsList endpoint="/payments/manager" scopeLabel="your hostels" />
		</div>
	);
}
