import { Loader2 } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { PaymentSuccessClient } from "@/components/payment/PaymentSuccessClient";

export const metadata: Metadata = {
	title: "Payment successful",
	description: "Check the confirmation of your SeatLagbe booking payment.",
};

function PaymentFallback() {
	return (
		<div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 px-4 text-center">
			<Loader2 className="h-7 w-7 animate-spin text-brand-700" />
			<p className="text-sm font-medium text-ink-600">
				Loading payment status…
			</p>
		</div>
	);
}

export default function PaymentSuccessPage() {
	return (
		<Suspense fallback={<PaymentFallback />}>
			<PaymentSuccessClient />
		</Suspense>
	);
}
