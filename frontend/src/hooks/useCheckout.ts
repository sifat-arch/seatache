"use client";

import { useCallback, useState } from "react";
import { toast } from "sonner";
import { api, getErrorMessage } from "@/lib/api";
import type { ApiEnvelope, CheckoutSessionResult } from "@/types";

export function useCheckout() {
	const [payingId, setPayingId] = useState<string | null>(null);

	const payNow = useCallback(async (bookingId: string) => {
		setPayingId(bookingId);
		try {
			const response = await api.post<ApiEnvelope<CheckoutSessionResult>>(
				"/payments/create-checkout-session",
				{ bookingId },
			);
			const url = response.data.data.url;
			if (!url) {
				throw new Error("Payment provider did not return a checkout URL.");
			}
			toast.success("Redirecting to secure Stripe Checkout…");
			window.location.assign(url);
		} catch (error) {
			toast.error(
				getErrorMessage(
					error,
					"Could not start checkout. Please try again in a moment.",
				),
			);
			setPayingId(null);
		}
	}, []);

	return { payNow, payingId };
}
