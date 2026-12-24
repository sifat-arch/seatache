"use client";

import {
	ArrowRight,
	Building2,
	CalendarDays,
	CheckCircle2,
	Clock3,
	CreditCard,
	Loader2,
	MapPin,
	RefreshCw,
	XCircle,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { type ReactNode, useEffect, useState } from "react";
import {
	BookingStatusBadge,
	PaymentStatusBadge,
} from "@/components/booking/StatusBadge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { useFetch } from "@/hooks/useFetch";
import { useStudentGuard } from "@/hooks/useStudentGuard";
import {
	formatCurrency,
	formatDate,
	formatDateTime,
	truncate,
} from "@/lib/format";
import type { BookingDetail, BookingStatus } from "@/types";

/** How often we re-fetch the booking while waiting for Stripe's webhook. */
const POLL_INTERVAL_MS = 3000;
/** After this many automatic checks we stop and ask the student to check again. */
const MAX_AUTO_POLLS = 10;

const NON_PAYABLE_COPY: Record<
	string,
	{ title: string; body: string; tone: "amber" | "rose" | "slate" }
> = {
	PENDING: {
		title: "This booking is not approved for payment yet",
		body: "Your application is still waiting for the hostel manager to approve it. Once approved, you will be able to complete payment from your booking page.",
		tone: "amber",
	},
	REJECTED: {
		title: "This application was rejected",
		body: "The hostel manager did not accept this application, so no payment can be made for it.",
		tone: "rose",
	},
	CANCELLED: {
		title: "This booking was cancelled",
		body: "This booking is cancelled and can no longer be paid. You can browse other hostels and apply for a new seat.",
		tone: "slate",
	},
	EXPIRED: {
		title: "This booking has expired",
		body: "The payment window for this booking has ended and the seat was released. Please apply again or choose another seat.",
		tone: "rose",
	},
};

function GuardLoader({ label }: { label: string }) {
	return (
		<div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 px-4 text-center">
			<Loader2 className="h-7 w-7 animate-spin text-brand-700" />
			<p className="text-sm font-medium text-ink-600">{label}</p>
		</div>
	);
}

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
	return (
		<div className="flex flex-col gap-0.5 py-2.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
			<dt className="text-xs font-medium uppercase tracking-wide text-ink-500">
				{label}
			</dt>
			<dd className="text-sm text-ink-900 sm:text-right">{children}</dd>
		</div>
	);
}

function BookingSummary({
	booking,
	reference,
}: {
	booking: BookingDetail;
	reference?: string | null;
}) {
	const room = booking.seat?.room;
	const hostel = room?.hostel;
	const paidPayment = (booking.payments ?? []).find(
		(payment) => payment.status === "SUCCEEDED",
	);
	const referenceValue = reference ?? paidPayment?.stripeSessionId ?? null;

	return (
		<div className="rounded-2xl border border-ink-200 bg-white p-5 text-left shadow-card sm:p-6">
			<div className="flex flex-wrap items-start justify-between gap-3">
				<div className="min-w-0">
					<p className="text-xs font-semibold uppercase tracking-wide text-ink-500">
						Booking summary
					</p>
					<h2 className="mt-1 text-lg font-bold tracking-tight text-ink-900">
						{hostel?.name ?? "Hostel booking"}
					</h2>
					{hostel ? (
						<p className="mt-0.5 flex items-center gap-1.5 text-sm text-ink-500">
							<MapPin className="h-3.5 w-3.5 shrink-0 text-brand-600" />
							{hostel.area}, {hostel.city}
						</p>
					) : null}
				</div>
				<div className="flex flex-wrap items-center gap-2">
					<BookingStatusBadge status={booking.status} />
					<PaymentStatusBadge status={booking.paymentStatus} />
				</div>
			</div>

			<dl className="mt-4 divide-y divide-ink-100 border-t border-ink-100 pt-1">
				<DetailRow label="Room & seat">
					<span className="font-semibold">
						Room {room?.roomNumber ?? "—"} · Seat {booking.seat?.label ?? "—"}
					</span>
				</DetailRow>
				<DetailRow label="Move-in date">
					<span className="inline-flex items-center gap-1.5">
						<CalendarDays className="h-3.5 w-3.5 text-ink-400" />
						{formatDate(booking.moveInDate)} · {booking.durationMonths}{" "}
						{booking.durationMonths === 1 ? "month" : "months"} (until{" "}
						{formatDate(booking.endDate)})
					</span>
				</DetailRow>
				<DetailRow label="Total amount">
					<span className="text-base font-bold text-ink-900">
						{formatCurrency(booking.totalAmount)}
					</span>
				</DetailRow>
				{paidPayment?.paidAt ? (
					<DetailRow label="Paid on">
						{formatDateTime(paidPayment.paidAt)}
					</DetailRow>
				) : null}
				{referenceValue ? (
					<DetailRow label="Payment reference">
						<code
							className="rounded-md bg-ink-100 px-1.5 py-0.5 font-mono text-[11px] text-ink-600"
							title={referenceValue}
						>
							{truncate(referenceValue, 34)}
						</code>
					</DetailRow>
				) : null}
			</dl>
		</div>
	);
}

export function PaymentSuccessClient() {
	const searchParams = useSearchParams();
	const bookingId = searchParams.get("bookingId");
	const sessionId = searchParams.get("session_id");
	const queryString = searchParams.toString();
	const intendedPath = `/payment/success${queryString ? `?${queryString}` : ""}`;

	const { allowed } = useStudentGuard(intendedPath);

	const { data: booking, loading, error, refetch } = useFetch<BookingDetail>(
		bookingId ? `/bookings/${bookingId}` : null,
		{ enabled: allowed && Boolean(bookingId) },
	);

	const [polls, setPolls] = useState(0);
	const [checking, setChecking] = useState(false);

	const awaitingWebhook = booking?.status === "APPROVED";
	const pollingExhausted = polls >= MAX_AUTO_POLLS;

	// While the booking is APPROVED (not yet PAID), re-fetch the booking from the
	// API. The Stripe webhook — not this redirect — is the source of truth.
	useEffect(() => {
		if (!awaitingWebhook || pollingExhausted) return;
		const timer = window.setTimeout(async () => {
			setChecking(true);
			await refetch();
			setPolls((count) => count + 1);
			setChecking(false);
		}, POLL_INTERVAL_MS);
		return () => window.clearTimeout(timer);
	}, [awaitingWebhook, pollingExhausted, polls, refetch]);

	const handleCheckAgain = async () => {
		setChecking(true);
		await refetch();
		setPolls(0);
		setChecking(false);
	};

	if (!allowed) {
		return <GuardLoader label="Checking your session…" />;
	}

	if (!bookingId) {
		return (
			<div className="container-page flex min-h-[60vh] items-center justify-center py-12">
				<div className="w-full max-w-lg rounded-3xl border border-ink-200 bg-white p-8 text-center shadow-card">
					<div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-rose-50 text-rose-600">
						<XCircle className="h-7 w-7" />
					</div>
					<h1 className="mt-4 text-xl font-bold tracking-tight text-ink-900">
						Missing booking reference
					</h1>
					<p className="mt-2 text-sm leading-relaxed text-ink-500">
						We could not tell which booking this payment belongs to. Open the
						booking from your dashboard to check its payment status.
					</p>
					<div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
						<ButtonLink href="/dashboard/student/bookings" variant="primary">
							Go to my bookings
						</ButtonLink>
						<ButtonLink href="/hostels" variant="outline">
							Browse hostels
						</ButtonLink>
					</div>
				</div>
			</div>
		);
	}

	if ((loading && !booking) || (!booking && !error)) {
		return (
			<div className="container-page py-10 sm:py-14">
				<div className="mx-auto w-full max-w-2xl">
					<div className="rounded-3xl border border-ink-200 bg-white p-8 text-center shadow-card">
						<div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 text-brand-700">
							<Loader2 className="h-7 w-7 animate-spin" />
						</div>
						<h1 className="mt-4 text-xl font-bold tracking-tight text-ink-900">
							Fetching your booking…
						</h1>
						<p className="mt-1.5 text-sm text-ink-500">
							We are checking the latest payment status with SeatLagbe.
						</p>
						<div className="mx-auto mt-6 max-w-md space-y-3 text-left">
							<Skeleton className="h-4 w-32" />
							<Skeleton className="h-6 w-56" />
							<Skeleton className="h-4 w-full" />
							<Skeleton className="h-4 w-2/3" />
						</div>
					</div>
				</div>
			</div>
		);
	}

	if (error && !booking) {
		return (
			<div className="container-page py-10 sm:py-14">
				<div className="mx-auto w-full max-w-2xl">
					<ErrorState
						title="Could not load this booking"
						message={
							error ||
							"This booking may not exist or you may not have permission to view it."
						}
						onRetry={() => void refetch()}
						action={
							<ButtonLink href="/dashboard/student/bookings" size="sm">
								My bookings
							</ButtonLink>
						}
					/>
				</div>
			</div>
		);
	}

	if (!booking) return null;

	const isPaid =
		booking.status === "PAID" || booking.status === "COMPLETED";

	if (isPaid) {
		return (
			<div className="container-page py-10 sm:py-14">
				<div className="mx-auto w-full max-w-2xl space-y-5">
					<div className="rounded-3xl border border-emerald-200 bg-white p-7 text-center shadow-card sm:p-9">
						<div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 ring-8 ring-emerald-50/60">
							<CheckCircle2 className="h-9 w-9" />
						</div>
						<p className="mt-5 text-xs font-semibold uppercase tracking-[0.18em] text-emerald-700">
							Payment confirmed
						</p>
						<h1 className="mt-1 text-2xl font-bold tracking-tight text-ink-900 sm:text-3xl">
							Payment successful!
						</h1>
						<p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-500">
							Your seat is confirmed. A receipt is available on your booking
							page, and the hostel manager can see your paid booking right
							away.
						</p>

						<div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
							<ButtonLink
								href={`/dashboard/student/bookings/${booking.id}`}
								size="lg"
							>
								View booking &amp; receipt
								<ArrowRight className="h-4 w-4" />
							</ButtonLink>
							<ButtonLink
								href="/dashboard/student/bookings"
								variant="outline"
								size="lg"
							>
								My bookings
							</ButtonLink>
						</div>
					</div>

					<BookingSummary booking={booking} reference={sessionId} />

					<p className="text-center text-xs text-ink-400">
						A confirmation from Stripe may also arrive in your email inbox.
					</p>
				</div>
			</div>
		);
	}

	if (awaitingWebhook) {
		return (
			<div className="container-page py-10 sm:py-14">
				<div className="mx-auto w-full max-w-2xl space-y-5">
					<div className="rounded-3xl border border-sky-200 bg-white p-7 text-center shadow-card sm:p-9">
						<div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-sky-50 text-sky-600 ring-8 ring-sky-50/60">
							<Loader2 className="h-8 w-8 animate-spin" />
						</div>
						<p className="mt-5 text-xs font-semibold uppercase tracking-[0.18em] text-sky-700">
							Payment received
						</p>
						<h1 className="mt-1 text-2xl font-bold tracking-tight text-ink-900 sm:text-3xl">
							Confirming your payment…
						</h1>
						<p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-500">
							Thanks for paying! We are waiting for Stripe&apos;s payment
							confirmation to mark this booking as paid. This usually takes
							just a few seconds.
						</p>

						{!pollingExhausted ? (
							<div className="mx-auto mt-5 flex max-w-md items-center justify-center gap-2 rounded-xl bg-sky-50 px-4 py-2.5 text-xs text-sky-800">
								<Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
								Checking automatically every few seconds… (attempt{" "}
								{Math.min(polls + 1, MAX_AUTO_POLLS)} of {MAX_AUTO_POLLS})
							</div>
						) : (
							<div className="mx-auto mt-5 max-w-md rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-left text-xs leading-relaxed text-amber-900">
								<p className="font-semibold">
									Still waiting for confirmation
								</p>
								<p className="mt-1">
									Stripe can occasionally take a little longer. Your seat
									stays reserved
									{booking.paymentDeadline
										? ` until ${formatDateTime(booking.paymentDeadline)}`
										: ""}
									. You can safely leave this page — the booking will update
									as soon as the payment is confirmed. Use the button below to
									check again.
								</p>
							</div>
						)}

						<div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
							<Button
								size="lg"
								loading={checking}
								disabled={checking}
								onClick={() => void handleCheckAgain()}
							>
								<RefreshCw className="h-4 w-4" />
								Check again
							</Button>
							<ButtonLink
								href={`/dashboard/student/bookings/${booking.id}`}
								variant="outline"
								size="lg"
							>
								View booking details
							</ButtonLink>
						</div>
					</div>

					<BookingSummary booking={booking} reference={sessionId} />
				</div>
			</div>
		);
	}

	const copy = NON_PAYABLE_COPY[booking.status] ?? {
		title: "This booking cannot be paid right now",
		body: "Check your booking page for the latest status, or browse other hostels to apply for a new seat.",
		tone: "slate" as const,
	};
	const toneClasses = {
		amber: {
			icon: "bg-amber-50 text-amber-600 ring-8 ring-amber-50/60",
			eyebrow: "text-amber-700",
		},
		rose: {
			icon: "bg-rose-50 text-rose-600 ring-8 ring-rose-50/60",
			eyebrow: "text-rose-700",
		},
		slate: {
			icon: "bg-slate-100 text-slate-500 ring-8 ring-slate-50",
			eyebrow: "text-slate-600",
		},
	}[copy.tone];

	const rejectedReason =
		booking.status === "REJECTED" ? booking.rejectionReason : null;

	return (
		<div className="container-page py-10 sm:py-14">
			<div className="mx-auto w-full max-w-2xl space-y-5">
				<div className="rounded-3xl border border-ink-200 bg-white p-7 text-center shadow-card sm:p-9">
					<div
						className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full ${toneClasses.icon}`}
					>
						{booking.status === "PENDING" ? (
							<Clock3 className="h-8 w-8" />
						) : (
							<XCircle className="h-8 w-8" />
						)}
					</div>
					<p
						className={`mt-5 text-xs font-semibold uppercase tracking-[0.18em] ${toneClasses.eyebrow}`}
					>
						{booking.status === "PENDING"
							? "Not ready for payment"
							: "Payment not completed"}
					</p>
					<h1 className="mt-1 text-2xl font-bold tracking-tight text-ink-900 sm:text-3xl">
						{copy.title}
					</h1>
					<p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-500">
						{copy.body}
					</p>
					{rejectedReason ? (
						<div className="mx-auto mt-4 max-w-md rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-left text-sm text-rose-800">
							<p className="text-[11px] font-semibold uppercase tracking-wide text-rose-600">
								Manager&apos;s reason
							</p>
							<p className="mt-1">{rejectedReason}</p>
						</div>
					) : null}

					<div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
						<ButtonLink
							href={`/dashboard/student/bookings/${booking.id}`}
							size="lg"
						>
							View booking details
						</ButtonLink>
						<ButtonLink href="/hostels" variant="outline" size="lg">
							<Building2 className="h-4 w-4" />
							Browse hostels
						</ButtonLink>
					</div>
				</div>

				<BookingSummary booking={booking} reference={sessionId} />

				<p className="flex items-center justify-center gap-1.5 text-center text-xs text-ink-400">
					<CreditCard className="h-3.5 w-3.5" />
					No charge is made unless Stripe confirms the payment.
				</p>
			</div>
		</div>
	);
}

/** Status helper used by the cancel page for a compact inline badge. */
export function isPaidStatus(status: BookingStatus | undefined): boolean {
	return status === "PAID" || status === "COMPLETED";
}
