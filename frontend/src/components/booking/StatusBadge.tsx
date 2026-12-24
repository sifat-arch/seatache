"use client";

export type BookingStatusValue =
	| "PENDING"
	| "APPROVED"
	| "PAID"
	| "COMPLETED"
	| "REJECTED"
	| "CANCELLED"
	| "EXPIRED";

const bookingToneClasses: Record<BookingStatusValue, string> = {
	PENDING: "bg-amber-50 text-amber-800 ring-amber-200",
	APPROVED: "bg-sky-50 text-sky-800 ring-sky-200",
	PAID: "bg-emerald-50 text-emerald-800 ring-emerald-200",
	COMPLETED: "bg-violet-50 text-violet-700 ring-violet-200",
	REJECTED: "bg-rose-50 text-rose-700 ring-rose-200",
	CANCELLED: "bg-slate-100 text-slate-600 ring-slate-200",
	EXPIRED: "bg-rose-50 text-rose-700 ring-rose-200",
};

const bookingDotClasses: Record<BookingStatusValue, string> = {
	PENDING: "bg-amber-500",
	APPROVED: "bg-sky-500",
	PAID: "bg-emerald-500",
	COMPLETED: "bg-violet-500",
	REJECTED: "bg-rose-500",
	CANCELLED: "bg-slate-400",
	EXPIRED: "bg-rose-500",
};

const bookingLabels: Record<BookingStatusValue, string> = {
	PENDING: "Pending",
	APPROVED: "Approved",
	PAID: "Paid",
	COMPLETED: "Completed",
	REJECTED: "Rejected",
	CANCELLED: "Cancelled",
	EXPIRED: "Expired",
};

export function BookingStatusBadge({
	status,
	className = "",
}: {
	status: BookingStatusValue;
	className?: string;
}) {
	return (
		<span
			className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide ring-1 ring-inset ${bookingToneClasses[status] ?? "bg-slate-100 text-slate-700 ring-slate-200"} ${className}`}
		>
			<span
				className={`h-1.5 w-1.5 rounded-full ${bookingDotClasses[status] ?? "bg-slate-400"}`}
				aria-hidden="true"
			/>
			{bookingLabels[status] ?? status}
		</span>
	);
}

import type { PaymentStatus } from "@/types";

const paymentToneClasses: Record<PaymentStatus, string> = {
	UNPAID: "bg-slate-100 text-slate-600 ring-slate-200",
	PENDING: "bg-amber-50 text-amber-800 ring-amber-200",
	SUCCEEDED: "bg-emerald-50 text-emerald-800 ring-emerald-200",
	FAILED: "bg-rose-50 text-rose-700 ring-rose-200",
	REFUNDED: "bg-violet-50 text-violet-700 ring-violet-200",
};

const paymentLabels: Record<PaymentStatus, string> = {
	UNPAID: "Unpaid",
	PENDING: "Payment pending",
	SUCCEEDED: "Paid",
	FAILED: "Payment failed",
	REFUNDED: "Refunded",
};

export function PaymentStatusBadge({
	status,
	className = "",
}: {
	status: PaymentStatus;
	className?: string;
}) {
	return (
		<span
			className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide ring-1 ring-inset ${paymentToneClasses[status] ?? "bg-slate-100 text-slate-700 ring-slate-200"} ${className}`}
		>
			{paymentLabels[status] ?? status}
		</span>
	);
}
