"use client";

import {
	ClipboardCheck,
	CheckCircle2,
} from "lucide-react";
import {
	BookingStatusBadge,
	PaymentStatusBadge,
} from "@/components/booking/StatusBadge";
import { Button } from "@/components/ui/Button";
import { useCountdown } from "@/hooks/useCountdown";
import {
	formatCurrency,
	formatDate,
	formatRelativeTime,
} from "@/lib/format";
import type { Booking } from "@/types";

export function BookingManageCard({
	booking,
	onApprove,
	onReject,
	onComplete,
	busyAction = null,
	showActions = true,
}: {
	booking: Booking;
	onApprove?: (booking: Booking) => void;
	onReject?: (booking: Booking) => void;
	onComplete?: (booking: Booking) => void;
	busyAction?: "approve" | "reject" | "complete" | null;
	showActions?: boolean;
}) {
	const countdown = useCountdown(
		booking.status === "APPROVED" ? booking.paymentDeadline : null,
	);
	const hostel = booking.seat?.room?.hostel;
	const room = booking.seat?.room;
	const isBusy = busyAction !== null;

	return (
		<article className="rounded-2xl border border-ink-200 bg-white p-5 shadow-card">
			<div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
				<div className="min-w-0 flex-1">
					<div className="flex flex-wrap items-center gap-2">
						<BookingStatusBadge status={booking.status} />
						<PaymentStatusBadge status={booking.paymentStatus} />
						<span className="text-xs text-ink-400">
							Applied {formatRelativeTime(booking.createdAt)}
						</span>
					</div>

					<div className="mt-3 grid gap-3 sm:grid-cols-2">
						<div>
							<p className="text-xs font-semibold uppercase tracking-wide text-ink-400">
								Student
							</p>
							<p className="mt-1 text-sm font-semibold text-ink-900">
								{booking.student?.name ?? "Student"}
							</p>
							<p className="text-xs text-ink-500">
								{booking.student?.email ?? "—"}
								{booking.student?.phone ? ` · ${booking.student.phone}` : ""}
							</p>
							{booking.student?.university ? (
								<p className="mt-0.5 text-xs text-ink-500">
									{booking.student.university}
								</p>
							) : null}
						</div>
						<div>
							<p className="text-xs font-semibold uppercase tracking-wide text-ink-400">
								Seat
							</p>
							<p className="mt-1 text-sm font-semibold text-ink-900">
								{hostel?.name ?? "Hostel"}
							</p>
							<p className="text-xs text-ink-500">
								{hostel ? `${hostel.area}, ${hostel.city}` : ""} · Room{" "}
								{room?.roomNumber ?? "—"} · Seat {booking.seat?.label ?? "—"}
							</p>
						</div>
					</div>

					<div className="mt-4 grid gap-2 text-xs sm:grid-cols-4">
						<div className="rounded-xl bg-ink-50 px-3 py-2">
							<p className="text-[11px] uppercase tracking-wide text-ink-400">
								Move-in
							</p>
							<p className="mt-0.5 font-medium text-ink-800">
								{formatDate(booking.moveInDate)}
							</p>
						</div>
						<div className="rounded-xl bg-ink-50 px-3 py-2">
							<p className="text-[11px] uppercase tracking-wide text-ink-400">
								Duration
							</p>
							<p className="mt-0.5 font-medium text-ink-800">
								{booking.durationMonths}{" "}
								{booking.durationMonths === 1 ? "month" : "months"}
							</p>
						</div>
						<div className="rounded-xl bg-ink-50 px-3 py-2">
							<p className="text-[11px] uppercase tracking-wide text-ink-400">
								Amount due
							</p>
							<p className="mt-0.5 font-bold text-ink-900">
								{formatCurrency(booking.totalAmount)}
							</p>
						</div>
						<div className="rounded-xl bg-ink-50 px-3 py-2">
							<p className="text-[11px] uppercase tracking-wide text-ink-400">
								Price locked
							</p>
							<p className="mt-0.5 font-medium text-ink-800">
								Rent {formatCurrency(booking.monthlyRentSnapshot)} + Fee{" "}
								{formatCurrency(booking.admissionFeeSnapshot)}
							</p>
						</div>
					</div>

					{booking.note ? (
						<div className="mt-3 rounded-xl border border-ink-200 bg-white px-3 py-2.5 text-xs leading-relaxed text-ink-600">
							<span className="font-semibold text-ink-700">Student note: </span>
							{booking.note}
						</div>
					) : null}

					{booking.status === "APPROVED" && booking.paymentDeadline ? (
						<div className="mt-3 inline-flex items-center rounded-lg bg-sky-50 px-2.5 py-1.5 text-xs font-medium text-sky-800 ring-1 ring-inset ring-sky-200">
							Payment deadline: {formatDate(booking.paymentDeadline)}{" "}
							{countdown.expired ? "(expired)" : `(${countdown.label})`}
						</div>
					) : null}

					{booking.status === "REJECTED" && booking.rejectionReason ? (
						<p className="mt-3 text-xs text-rose-700">
							<span className="font-semibold">Rejection reason: </span>
							{booking.rejectionReason}
						</p>
					) : null}

					{booking.reviewedBy && booking.reviewedAt ? (
						<p className="mt-2 text-xs text-ink-400">
							{booking.status === "REJECTED" ? "Reviewed" : "Processed"} by{" "}
							{booking.reviewedBy.name} on {formatDate(booking.reviewedAt)}
						</p>
					) : null}
				</div>

				{showActions && booking.status === "PENDING" ? (
					<div className="flex shrink-0 flex-col gap-2 sm:flex-row xl:flex-col">
						<Button
							variant="success"
							size="sm"
							loading={busyAction === "approve"}
							disabled={isBusy}
							onClick={() => onApprove?.(booking)}
						>
							<CheckCircle2 className="h-4 w-4" />
							Approve
						</Button>
						<Button
							variant="outline"
							size="sm"
							loading={busyAction === "reject"}
							disabled={isBusy}
							onClick={() => onReject?.(booking)}
							className="text-rose-700 hover:border-rose-200 hover:bg-rose-50"
						>
							Reject
						</Button>
					</div>
				) : null}

				{showActions && booking.status === "PAID" ? (
					<div className="flex shrink-0 flex-col gap-2 sm:flex-row xl:flex-col">
						<Button
							variant="primary"
							size="sm"
							loading={busyAction === "complete"}
							disabled={isBusy}
							onClick={() => onComplete?.(booking)}
						>
							<ClipboardCheck className="h-4 w-4" />
							Mark completed
						</Button>
					</div>
				) : null}
			</div>
		</article>
	);
}
