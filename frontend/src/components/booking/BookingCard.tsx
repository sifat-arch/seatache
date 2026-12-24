"use client";

import {
	Building2,
	CalendarDays,
	Clock,
	MapPin,
	XCircle,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import {
	BookingStatusBadge,
	PaymentStatusBadge,
} from "@/components/booking/StatusBadge";
import { useCountdown } from "@/hooks/useCountdown";
import { getRoomTypeLabel } from "@/lib/constants";
import {
	formatCurrency,
	formatDate,
	formatDateTime,
} from "@/lib/format";
import type { Booking } from "@/types";

export function BookingCard({
	booking,
	actions,
	href,
}: {
	booking: Booking;
	actions?: ReactNode;
	href?: string;
}) {
	const countdown = useCountdown(
		booking.status === "APPROVED" ? booking.paymentDeadline : null,
	);
	const hostel = booking.seat?.room?.hostel;
	const room = booking.seat?.room;

	return (
		<article className="rounded-2xl border border-ink-200 bg-white p-5 shadow-card">
			<div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
				<div className="min-w-0 flex-1">
					<div className="flex flex-wrap items-center gap-2">
						<BookingStatusBadge status={booking.status} />
						<PaymentStatusBadge status={booking.paymentStatus} />
						<span className="text-xs text-ink-400">
							Applied {formatDate(booking.createdAt)}
						</span>
					</div>

					<div className="mt-3 flex items-start gap-3">
						<div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
							<Building2 className="h-5 w-5" />
						</div>
						<div className="min-w-0">
							<h3 className="text-base font-semibold text-ink-900">
								{href ? (
									<Link href={href} className="hover:text-brand-700">
										{hostel?.name ?? "Hostel"}
									</Link>
								) : (
									(hostel?.name ?? "Hostel")
								)}
							</h3>
							<p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-500">
								<span className="inline-flex items-center gap-1">
									<MapPin className="h-3.5 w-3.5" />
									{hostel
										? `${hostel.area}, ${hostel.city}`
										: "Location unavailable"}
								</span>
								<span className="text-ink-300">•</span>
								<span>
									Room {room?.roomNumber ?? "—"} ·{" "}
									{getRoomTypeLabel(room?.type)} · Seat{" "}
									<span className="font-semibold text-ink-700">
										{booking.seat?.label ?? "—"}
									</span>
								</span>
							</p>
						</div>
					</div>

					<div className="mt-4 grid gap-2.5 text-sm sm:grid-cols-3">
						<div className="rounded-xl bg-ink-50 px-3 py-2.5">
							<p className="text-[11px] font-medium uppercase tracking-wide text-ink-400">
								Move-in
							</p>
							<p className="mt-0.5 font-medium text-ink-800">
								{formatDate(booking.moveInDate)}
							</p>
						</div>
						<div className="rounded-xl bg-ink-50 px-3 py-2.5">
							<p className="text-[11px] font-medium uppercase tracking-wide text-ink-400">
								Duration
							</p>
							<p className="mt-0.5 font-medium text-ink-800">
								{booking.durationMonths}{" "}
								{booking.durationMonths === 1 ? "month" : "months"}
							</p>
						</div>
						<div className="rounded-xl bg-ink-50 px-3 py-2.5">
							<p className="text-[11px] font-medium uppercase tracking-wide text-ink-400">
								Total due
							</p>
							<p className="mt-0.5 font-bold text-ink-900">
								{formatCurrency(booking.totalAmount)}
							</p>
						</div>
					</div>

					{booking.status === "APPROVED" && booking.paymentDeadline ? (
						<div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-medium text-sky-800">
							<Clock className="h-3.5 w-3.5" />
							{countdown.expired
								? "Payment window has ended — this booking will expire."
								: `Pay within ${countdown.label.replace(" left", "")} · deadline ${formatDateTime(booking.paymentDeadline)}`}
						</div>
					) : null}

					{booking.status === "REJECTED" && booking.rejectionReason ? (
						<div className="mt-3 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700">
							<XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
							<span>
								<span className="font-semibold">Rejection reason: </span>
								{booking.rejectionReason}
							</span>
						</div>
					) : null}

					{booking.note ? (
						<p className="mt-3 text-xs leading-relaxed text-ink-500">
							<span className="font-semibold text-ink-600">Your note: </span>
							{booking.note}
						</p>
					) : null}
				</div>

				{actions ? (
					<div className="flex shrink-0 flex-wrap items-center gap-2 lg:flex-col lg:items-stretch">
						{actions}
					</div>
				) : null}
			</div>
		</article>
	);
}

export function BookingDatesSummary({ booking }: { booking: Booking }) {
	return (
		<div className="flex flex-wrap items-center gap-3 text-xs text-ink-500">
			<span className="inline-flex items-center gap-1">
				<CalendarDays className="h-3.5 w-3.5" />
				{formatDate(booking.moveInDate)} → {formatDate(booking.endDate)}
			</span>
		</div>
	);
}
