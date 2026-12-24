import { Loader2 } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { PaymentCancelClient } from "@/components/payment/PaymentCancelClient";

export const metadata: Metadata = {
	title: "Payment cancelled",
	description: "Your SeatLagbe payment was cancelled — retry before the deadline.",
};

function PaymentFallback() {
	return (
		<div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 px-4 text-center">
			<Loader2 className="h-7 w-7 animate-spin text-brand-700" />
			<p className="text-sm font-medium text-ink-600">Loading your booking…</p>
		</div>
	);
}

export default function PaymentCancelPage() {
	return (
		<Suspense fallback={<PaymentFallback />}>
			<PaymentCancelClient />
		</Suspense>
	);
}
