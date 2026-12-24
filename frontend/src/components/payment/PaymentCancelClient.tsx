"use client";

import {
	ArrowLeft,
	Building2,
	CalendarDays,
	CheckCircle2,
	Clock3,
	CreditCard,
	Loader2,
	MapPin,
	ShieldCheck,
	Wallet,
	XCircle,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import {
	BookingStatusBadge,
	PaymentStatusBadge,
} from "@/components/booking/StatusBadge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { useCountdown } from "@/hooks/useCountdown";
import { useCheckout } from "@/hooks/useCheckout";
import { useFetch } from "@/hooks/useFetch";
import { useStudentGuard } from "@/hooks/useStudentGuard";
import {
	formatCurrency,
	formatDate,
	formatDateTime,
} from "@/lib/format";
import type { BookingDetail, BookingStatus } from "@/types";

const NON_PAYABLE_COPY: Record<
	string,
	{ title: string; body: string; tone: "amber" | "rose" | "slate" }
> = {
	PENDING: {
		title: "This booking isn't approved for payment yet",
		body: "Your application is still waiting for the hostel manager to approve it. Once approved, you will be able to complete payment from your booking page.",
		tone: "amber",
	},
	REJECTED: {
		title: "This application was rejected",
		body: "The hostel manager did not accept this application, so there is nothing to pay.",
		tone: "rose",
	},
	CANCELLED: {
		title: "This booking was cancelled",
		body: "This booking is cancelled and no payment is needed. You can browse other hostels and apply for a new seat.",
		tone: "slate",
	},
	EXPIRED: {
		title: "Your payment window has expired",
		body: "The seat was released because payment was not completed in time. You can apply again for this seat or browse other hostels.",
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

function Row({ label, children }: { label: string; children: React.ReactNode }) {
	return (
		<div className="flex flex-col gap-0.5 py-2.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
			<dt className="text-xs font-medium uppercase tracking-wide text-ink-500">
				{label}
			</dt>
			<dd className="text-sm text-ink-900 sm:text-right">{children}</dd>
		</div>
	);
}

export function PaymentCancelClient() {
	const searchParams = useSearchParams();
	const bookingId = searchParams.get("bookingId");
	const queryString = searchParams.toString();
	const intendedPath = `/payment/cancel${queryString ? `?${queryString}` : ""}`;

	const { allowed } = useStudentGuard(intendedPath);
	const { payNow, payingId } = useCheckout();

	const { data: booking, loading, error, refetch } = useFetch<BookingDetail>(
		bookingId ? `/bookings/${bookingId}` : null,
		{ enabled: allowed && Boolean(bookingId) },
	);

	const countdown = useCountdown(
		booking?.status === "APPROVED" ? booking.paymentDeadline : null,
	);

	if (!allowed) {
		return <GuardLoader label="Checking your session…" />;
	}

	if (!bookingId) {
		return (
			<div className="container-page flex min-h-[60vh] items-center justify-center py-12">
				<div className="w-full max-w-lg rounded-3xl border border-ink-200 bg-white p-8 text-center shadow-card">
					<div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 text-amber-600">
						<CreditCard className="h-7 w-7" />
					</div>
					<h1 className="mt-4 text-xl font-bold tracking-tight text-ink-900">
						Missing booking reference
					</h1>
					<p className="mt-2 text-sm leading-relaxed text-ink-500">
						We could not tell which booking this payment belongs to. Open the
						booking from your dashboard to continue with payment.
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
							Loading your booking…
						</h1>
						<p className="mt-1.5 text-sm text-ink-500">
							We are checking that your seat is still reserved.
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

	const room = booking.seat?.room;
	const hostel = room?.hostel;
	const bookingStatus: BookingStatus = booking.status;

	const summary = (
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
				<Row label="Room & seat">
					<span className="font-semibold">
						Room {room?.roomNumber ?? "—"} · Seat {booking.seat?.label ?? "—"}
					</span>
				</Row>
				<Row label="Move-in date">
					<span className="inline-flex items-center gap-1.5">
						<CalendarDays className="h-3.5 w-3.5 text-ink-400" />
						{formatDate(booking.moveInDate)} · {booking.durationMonths}{" "}
						{booking.durationMonths === 1 ? "month" : "months"} (until{" "}
						{formatDate(booking.endDate)})
					</span>
				</Row>
				<Row label="Total amount due">
					<span className="text-base font-bold text-ink-900">
						{formatCurrency(booking.totalAmount)}
					</span>
				</Row>
			</dl>
		</div>
	);

	// The booking may have been paid in the meantime (e.g. the student opened this
	// cancelled checkout URL after a successful payment).
	if (bookingStatus === "PAID" || bookingStatus === "COMPLETED") {
		return (
			<div className="container-page py-10 sm:py-14">
				<div className="mx-auto w-full max-w-2xl space-y-5">
					<div className="rounded-3xl border border-emerald-200 bg-white p-7 text-center shadow-card sm:p-9">
						<div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 ring-8 ring-emerald-50/60">
							<CheckCircle2 className="h-9 w-9" />
						</div>
						<p className="mt-5 text-xs font-semibold uppercase tracking-[0.18em] text-emerald-700">
							Good news
						</p>
						<h1 className="mt-1 text-2xl font-bold tracking-tight text-ink-900 sm:text-3xl">
							This booking is already paid
						</h1>
						<p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-500">
							Stripe confirmed your payment, so there is nothing left to do for
							this booking. No additional charge was made.
						</p>
						<div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
							<ButtonLink
								href={`/dashboard/student/bookings/${booking.id}`}
								size="lg"
							>
								View booking &amp; receipt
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
					{summary}
				</div>
			</div>
		);
	}

	if (bookingStatus === "APPROVED") {
		const deadlinePassed = countdown.expired;
		return (
			<div className="container-page py-10 sm:py-14">
				<div className="mx-auto w-full max-w-2xl space-y-5">
					<div className="rounded-3xl border border-amber-200 bg-white p-7 text-center shadow-card sm:p-9">
						<div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-50 text-amber-600 ring-8 ring-amber-50/60">
							<CreditCard className="h-8 w-8" />
						</div>
						<p className="mt-5 text-xs font-semibold uppercase tracking-[0.18em] text-amber-700">
							Checkout cancelled
						</p>
						<h1 className="mt-1 text-2xl font-bold tracking-tight text-ink-900 sm:text-3xl">
							Payment cancelled
						</h1>
						<p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-500">
							No money was taken. Your seat is still reserved — complete payment
							before the deadline to confirm your booking.
						</p>

						{deadlinePassed ? (
							<div className="mx-auto mt-5 flex max-w-md items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-left text-xs leading-relaxed text-rose-800">
								<Clock3 className="mt-0.5 h-4 w-4 shrink-0" />
								<p>
									<span className="font-semibold">
										The payment window appears to have ended.
									</span>{" "}
									If the deadline has passed, the seat will be released
									automatically. Check the booking page for the latest status
									before trying again.
								</p>
							</div>
						) : (
							<div className="mx-auto mt-5 flex max-w-md flex-col gap-1 rounded-xl bg-sky-50 px-4 py-3 text-xs text-sky-900">
								<p className="flex items-center justify-center gap-1.5 font-semibold">
									<Clock3 className="h-3.5 w-3.5" />
									{countdown.label || "Seat reserved"}
								</p>
								<p className="text-sky-800">
									Payment deadline: {formatDateTime(booking.paymentDeadline)}
								</p>
							</div>
						)}

						<div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
							<Button
								variant="success"
								size="lg"
								loading={payingId === booking.id}
								disabled={deadlinePassed}
								onClick={() => void payNow(booking.id)}
							>
								<Wallet className="h-4 w-4" />
								Try payment again · {formatCurrency(booking.totalAmount)}
							</Button>
							<ButtonLink
								href={`/dashboard/student/bookings/${booking.id}`}
								variant="outline"
								size="lg"
							>
								<ArrowLeft className="h-4 w-4" />
								Back to booking
							</ButtonLink>
						</div>

						<p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-ink-400">
							<ShieldCheck className="h-3.5 w-3.5" />
							You will be redirected to Stripe&apos;s secure checkout page.
						</p>
					</div>

					{summary}

					<div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-ink-500">
						<ButtonLink
							href="/dashboard/student/bookings"
							variant="ghost"
							size="sm"
						>
							<ArrowLeft className="h-3.5 w-3.5" />
							My bookings
						</ButtonLink>
						<ButtonLink href="/hostels" variant="ghost" size="sm">
							<Building2 className="h-3.5 w-3.5" />
							Browse hostels
						</ButtonLink>
					</div>
				</div>
			</div>
		);
	}

	const copy = NON_PAYABLE_COPY[bookingStatus] ?? {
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
		bookingStatus === "REJECTED" ? booking.rejectionReason : null;

	return (
		<div className="container-page py-10 sm:py-14">
			<div className="mx-auto w-full max-w-2xl space-y-5">
				<div className="rounded-3xl border border-ink-200 bg-white p-7 text-center shadow-card sm:p-9">
					<div
						className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full ${toneClasses.icon}`}
					>
						{bookingStatus === "PENDING" ? (
							<Clock3 className="h-8 w-8" />
						) : (
							<XCircle className="h-8 w-8" />
						)}
					</div>
					<p
						className={`mt-5 text-xs font-semibold uppercase tracking-[0.18em] ${toneClasses.eyebrow}`}
					>
						{bookingStatus === "PENDING"
							? "Not ready for payment"
							: "Nothing to pay"}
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

				{summary}

				<div className="flex justify-center">
					<ButtonLink
						href="/dashboard/student/bookings"
						variant="ghost"
						size="sm"
					>
						<ArrowLeft className="h-3.5 w-3.5" />
						Back to my bookings
					</ButtonLink>
				</div>
			</div>
		</div>
	);
}
