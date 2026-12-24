"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
	ArrowLeft,
	Building2,
	CalendarDays,
	ClipboardCheck,
	Clock,
	MapPin,
	Pencil,
	Printer,
	Wallet,
	XCircle,
} from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { PriceBreakdown } from "@/components/booking/PriceBreakdown";
import {
	BookingStatusBadge,
	PaymentStatusBadge,
} from "@/components/booking/StatusBadge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { ErrorState } from "@/components/ui/ErrorState";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Skeleton } from "@/components/ui/Skeleton";
import { Textarea } from "@/components/ui/Textarea";
import { useAuth } from "@/context/AuthContext";
import { useCountdown } from "@/hooks/useCountdown";
import { useCheckout } from "@/hooks/useCheckout";
import { useFetch } from "@/hooks/useFetch";
import { api, getErrorMessage } from "@/lib/api";
import { getRoomTypeLabel } from "@/lib/constants";
import {
	formatCurrency,
	formatDate,
	formatDateTime,
	getTodayInputValue,
	toDateInputValue,
} from "@/lib/format";
import {
	bookingUpdateSchema,
	type BookingUpdateFormValues,
} from "@/lib/validations";
import type { ApiEnvelope, BookingDetail } from "@/types";

export default function StudentBookingDetailPage() {
	const params = useParams<{ id: string }>();
	const bookingId = params?.id;
	const { user } = useAuth();

	const { data: booking, loading, error, refetch } = useFetch<BookingDetail>(
		bookingId ? `/bookings/${bookingId}` : null,
	);
	const [editOpen, setEditOpen] = useState(false);
	const [cancelOpen, setCancelOpen] = useState(false);
	const [cancelling, setCancelling] = useState(false);
	const [serverError, setServerError] = useState<string | null>(null);
	const { payNow, payingId } = useCheckout();

	const countdown = useCountdown(
		booking?.status === "APPROVED" ? booking.paymentDeadline : null,
	);

	const {
		register,
		handleSubmit,
		reset,
		formState: { errors, isSubmitting },
	} = useForm<BookingUpdateFormValues>({
		resolver: zodResolver(bookingUpdateSchema),
		defaultValues: { moveInDate: "", note: "" },
	});

	useEffect(() => {
		if (editOpen && booking) {
			reset({
				moveInDate: toDateInputValue(booking.moveInDate),
				note: booking.note ?? "",
			});
			setServerError(null);
		}
	}, [editOpen, booking, reset]);

	if (loading && !booking) {
		return (
			<div className="space-y-5">
				<Skeleton className="h-5 w-36" />
				<Skeleton className="h-28 w-full rounded-2xl" />
				<div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
					<div className="space-y-4">
						<Skeleton className="h-64 w-full rounded-2xl" />
						<Skeleton className="h-44 w-full rounded-2xl" />
					</div>
					<Skeleton className="h-72 w-full rounded-2xl" />
				</div>
			</div>
		);
	}

	if (error || !booking) {
		return (
			<div>
				<Link
					href="/dashboard/student/bookings"
					className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-ink-500 hover:text-brand-700"
				>
					<ArrowLeft className="h-4 w-4" />
					Back to my bookings
				</Link>
				<ErrorState
					title="Could not load this booking"
					message={
						error ??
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
		);
	}

	const hostel = booking.seat?.room?.hostel;
	const room = booking.seat?.room;
	const canEdit = booking.status === "PENDING";
	const canCancel =
		booking.status === "PENDING" || booking.status === "APPROVED";
	const canPay = booking.status === "APPROVED";
	const paidPayments = (booking.payments ?? []).filter(
		(payment) => payment.status === "SUCCEEDED",
	);
	const canPrint =
		booking.status === "PAID" || booking.status === "COMPLETED";

	const onEditSubmit = async (values: BookingUpdateFormValues) => {
		setServerError(null);
		try {
			await api.patch<ApiEnvelope<BookingDetail>>(`/bookings/${booking.id}`, {
				moveInDate: values.moveInDate,
				note: values.note?.trim() || undefined,
			});
			toast.success("Your application has been updated.");
			setEditOpen(false);
			await refetch();
		} catch (err) {
			const message = getErrorMessage(err, "Could not update this booking.");
			setServerError(message);
			toast.error(message);
		}
	};

	const handleCancel = async () => {
		setCancelling(true);
		try {
			await api.patch<ApiEnvelope<BookingDetail>>(
				`/bookings/${booking.id}/cancel`,
			);
			toast.success("Your booking has been cancelled.");
			setCancelOpen(false);
			await refetch();
		} catch (err) {
			toast.error(getErrorMessage(err, "Could not cancel this booking."));
		} finally {
			setCancelling(false);
		}
	};

	const handlePrint = () => {
		window.print();
	};

	return (
		<div>
			<Link
				href="/dashboard/student/bookings"
				className="print-hide mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-ink-500 hover:text-brand-700"
			>
				<ArrowLeft className="h-4 w-4" />
				Back to my bookings
			</Link>

			<div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
				<div>
					<p className="eyebrow">Booking details</p>
					<h1 className="mt-1 text-2xl font-bold tracking-tight text-ink-900 sm:text-3xl">
						{hostel?.name ?? "Hostel booking"}
					</h1>
					<div className="mt-2 flex flex-wrap items-center gap-2">
						<BookingStatusBadge status={booking.status} />
						<PaymentStatusBadge status={booking.paymentStatus} />
						<span className="text-xs text-ink-400">
							Booking ID: <span className="font-mono">{booking.id}</span>
						</span>
					</div>
				</div>
				<div className="print-hide flex flex-wrap gap-2">
					{canEdit ? (
						<Button
							variant="outline"
							size="sm"
							onClick={() => setEditOpen(true)}
						>
							<Pencil className="h-3.5 w-3.5" />
							Edit application
						</Button>
					) : null}
					{canPay ? (
						<Button
							variant="success"
							size="sm"
							loading={payingId === booking.id}
							onClick={() => void payNow(booking.id)}
						>
							<Wallet className="h-3.5 w-3.5" />
							Pay now
						</Button>
					) : null}
					{canPrint ? (
						<Button variant="outline" size="sm" onClick={handlePrint}>
							<Printer className="h-3.5 w-3.5" />
							Print receipt
						</Button>
					) : null}
					{canCancel ? (
						<Button
							variant="ghost"
							size="sm"
							className="text-rose-600 hover:bg-rose-50"
							onClick={() => setCancelOpen(true)}
						>
							Cancel booking
						</Button>
					) : null}
				</div>
			</div>

			{booking.status === "APPROVED" ? (
				<div
					className={`print-hide mb-5 flex flex-col gap-2 rounded-2xl border px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between ${
						countdown.expired
							? "border-rose-200 bg-rose-50 text-rose-800"
							: "border-sky-200 bg-sky-50 text-sky-900"
					}`}
				>
					<div className="flex items-start gap-2.5">
						<Clock className="mt-0.5 h-4 w-4 shrink-0" />
						<div className="text-sm">
							<p className="font-semibold">
								{countdown.expired
									? "Your payment window has ended."
									: "Your application was approved — complete payment to confirm your seat."}
							</p>
							<p className="mt-0.5 text-xs opacity-80">
								Payment deadline: {formatDateTime(booking.paymentDeadline)}
								{!countdown.expired ? ` · ${countdown.label}` : ""}
							</p>
						</div>
					</div>
					<Button
						variant="success"
						size="sm"
						loading={payingId === booking.id}
						onClick={() => void payNow(booking.id)}
						className="shrink-0"
					>
						<Wallet className="h-3.5 w-3.5" />
						Pay {formatCurrency(booking.totalAmount)}
					</Button>
				</div>
			) : null}

			{booking.status === "PENDING" ? (
				<div className="print-hide mb-5 flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3.5 text-sm text-amber-900">
					<Clock className="mt-0.5 h-4 w-4 shrink-0" />
					<div>
						<p className="font-semibold">Waiting for manager approval</p>
						<p className="mt-0.5 text-xs leading-relaxed text-amber-800">
							You can still edit your move-in date or note while the application is
							pending. Once approved, the seat is reserved for 24 hours for
							payment.
						</p>
					</div>
				</div>
			) : null}

			{booking.status === "REJECTED" ? (
				<div className="print-hide mb-5 flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-sm text-rose-800">
					<XCircle className="mt-0.5 h-4 w-4 shrink-0" />
					<div>
						<p className="font-semibold">This application was rejected</p>
						<p className="mt-1 text-sm">
							<span className="font-medium">Reason from manager: </span>
							{booking.rejectionReason || "No reason was provided."}
						</p>
						{booking.reviewedBy ? (
							<p className="mt-1 text-xs text-rose-600">
								Reviewed by {booking.reviewedBy.name}
								{booking.reviewedAt
									? ` on ${formatDate(booking.reviewedAt)}`
									: ""}
							</p>
						) : null}
					</div>
				</div>
			) : null}

			{booking.status === "PAID" || booking.status === "COMPLETED" ? (
				<div className="print-hide mb-5 flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-sm text-emerald-900">
					<ClipboardCheck className="mt-0.5 h-4 w-4 shrink-0" />
					<div>
						<p className="font-semibold">
							{booking.status === "COMPLETED"
								? "Your stay is completed."
								: "Payment confirmed — your seat is booked!"}
						</p>
						<p className="mt-0.5 text-xs leading-relaxed text-emerald-800">
							{booking.status === "COMPLETED"
								? "Thanks for staying with SeatLagbe. You can print your receipt below."
								: "The hostel manager will mark your booking as completed at checkout. You can print this receipt any time."}
						</p>
					</div>
				</div>
			) : null}

			<div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
				<div className="space-y-5">
					<section className="receipt-print rounded-2xl border border-ink-200 bg-white p-5 shadow-card sm:p-6">
						<div className="flex items-center justify-between gap-4 border-b border-ink-100 pb-4">
							<div>
								<p className="text-xs font-semibold uppercase tracking-wider text-brand-700">
									SeatLagbe
								</p>
								<h2 className="mt-1 text-lg font-bold text-ink-900">
									Booking summary
								</h2>
							</div>
							{canPrint ? (
								<span className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-emerald-800">
									Official receipt
								</span>
							) : null}
						</div>

						<div className="mt-4 flex items-start gap-3">
							<span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
								<Building2 className="h-5 w-5" />
							</span>
							<div className="min-w-0">
								<h3 className="text-base font-semibold text-ink-900">
									{hostel?.name ?? "Hostel"}
								</h3>
								<p className="mt-0.5 flex items-start gap-1 text-xs text-ink-500">
									<MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
									<span>
										{hostel?.address}
										{hostel ? `, ${hostel.area}, ${hostel.city}` : ""}
									</span>
								</p>
							</div>
						</div>

						<div className="mt-5 grid gap-3 sm:grid-cols-2">
							<div className="rounded-xl bg-ink-50 px-3.5 py-3">
								<p className="text-[11px] font-medium uppercase tracking-wide text-ink-400">
									Room &amp; seat
								</p>
								<p className="mt-1 text-sm font-semibold text-ink-900">
									Room {room?.roomNumber ?? "—"} ·{" "}
									{getRoomTypeLabel(room?.type)}
								</p>
								<p className="mt-0.5 text-xs text-ink-500">
									Seat {booking.seat?.label ?? "—"}
									{room ? ` · Floor ${room.floor}` : ""}
								</p>
							</div>
							<div className="rounded-xl bg-ink-50 px-3.5 py-3">
								<p className="text-[11px] font-medium uppercase tracking-wide text-ink-400">
									Stay period
								</p>
								<p className="mt-1 text-sm font-semibold text-ink-900">
									{formatDate(booking.moveInDate)} → {formatDate(booking.endDate)}
								</p>
								<p className="mt-0.5 text-xs text-ink-500">
									{booking.durationMonths}{" "}
									{booking.durationMonths === 1 ? "month" : "months"}
								</p>
							</div>
							<div className="rounded-xl bg-ink-50 px-3.5 py-3">
								<p className="text-[11px] font-medium uppercase tracking-wide text-ink-400">
									Student
								</p>
								<p className="mt-1 text-sm font-semibold text-ink-900">
									{booking.student?.name ?? user?.name ?? "Student"}
								</p>
								<p className="mt-0.5 text-xs text-ink-500">
									{booking.student?.email ?? user?.email ?? ""}
								</p>
								{booking.student?.university ? (
									<p className="text-xs text-ink-500">
										{booking.student.university}
									</p>
								) : null}
							</div>
							<div className="rounded-xl bg-ink-50 px-3.5 py-3">
								<p className="text-[11px] font-medium uppercase tracking-wide text-ink-400">
									Applied on
								</p>
								<p className="mt-1 text-sm font-semibold text-ink-900">
									{formatDate(booking.createdAt)}
								</p>
								{booking.reviewedAt ? (
									<p className="mt-0.5 text-xs text-ink-500">
										Reviewed {formatDate(booking.reviewedAt)}
									</p>
								) : null}
							</div>
						</div>

						{booking.note ? (
							<div className="mt-4 rounded-xl border border-ink-200 px-3.5 py-3">
								<p className="text-[11px] font-medium uppercase tracking-wide text-ink-400">
									Note to manager
								</p>
								<p className="mt-1 whitespace-pre-line text-sm text-ink-600">
									{booking.note}
								</p>
							</div>
						) : null}

						<div className="mt-5">
							<h3 className="mb-2 text-sm font-semibold text-ink-900">
								Price breakdown
							</h3>
							<PriceBreakdown
								monthlyRent={booking.monthlyRentSnapshot}
								admissionFee={booking.admissionFeeSnapshot}
								totalAmount={booking.totalAmount}
							/>
							<p className="mt-2 text-[11px] tracking-wide text-ink-400">
								Prices are locked at the time of application and do not change if
								the manager later updates the rent.
							</p>
						</div>
					</section>

					<section className="print-hide rounded-2xl border border-ink-200 bg-white p-5 shadow-card sm:p-6">
						<h2 className="text-base font-semibold text-ink-900">
							Payment history
						</h2>
						<p className="mt-1 text-xs text-ink-500">
							Every checkout attempt for this booking is recorded here.
						</p>
						{!booking.payments || booking.payments.length === 0 ? (
							<p className="mt-4 rounded-xl bg-ink-50 px-3.5 py-3 text-sm text-ink-500">
								No payments have been started for this booking yet.
							</p>
						) : (
							<div className="mt-4 overflow-x-auto">
								<table className="w-full min-w-[560px] text-left text-sm">
									<thead>
										<tr className="border-b border-ink-200 text-[11px] uppercase tracking-wide text-ink-400">
											<th className="pb-2 pr-3 font-medium">Date</th>
											<th className="pb-2 pr-3 font-medium">Amount</th>
											<th className="pb-2 pr-3 font-medium">Status</th>
											<th className="pb-2 font-medium">Stripe session</th>
										</tr>
									</thead>
									<tbody className="divide-y divide-ink-100">
										{booking.payments.map((payment) => (
											<tr key={payment.id}>
												<td className="py-2.5 pr-3 text-ink-600">
													{formatDate(payment.createdAt)}
												</td>
												<td className="py-2.5 pr-3 font-semibold text-ink-900">
													{formatCurrency(payment.amount)}
												</td>
												<td className="py-2.5 pr-3">
													<PaymentStatusBadge status={payment.status} />
												</td>
												<td className="py-2.5 font-mono text-xs text-ink-500">
													{payment.stripeSessionId || "—"}
												</td>
											</tr>
										))}
									</tbody>
								</table>
							</div>
						)}
					</section>
				</div>

				<aside className="print-hide space-y-4">
					<div className="rounded-2xl border border-ink-200 bg-white p-5 shadow-card">
						<h2 className="text-base font-semibold text-ink-900">
							Booking timeline
						</h2>
						<ol className="mt-4 space-y-4">
							<li className="flex gap-3">
								<span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-brand-600" />
								<div>
									<p className="text-sm font-medium text-ink-800">
										Application submitted
									</p>
									<p className="text-xs text-ink-400">
										{formatDateTime(booking.createdAt)}
									</p>
								</div>
							</li>
							<li className="flex gap-3">
								<span
									className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${
										["APPROVED", "PAID", "COMPLETED"].includes(booking.status)
											? "bg-sky-500"
											: booking.status === "PENDING"
												? "bg-amber-400"
												: booking.status === "REJECTED"
													? "bg-rose-500"
													: "bg-ink-300"
									}`}
								/>
								<div>
									<p className="text-sm font-medium text-ink-800">
										Manager review
									</p>
									<p className="text-xs text-ink-400">
										{booking.reviewedAt
											? `${formatDateTime(booking.reviewedAt)}${booking.reviewedBy ? ` · ${booking.reviewedBy.name}` : ""}`
											: "Waiting for review"}
									</p>
								</div>
							</li>
							<li className="flex gap-3">
								<span
									className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${
										booking.paymentStatus === "SUCCEEDED"
											? "bg-emerald-500"
											: booking.status === "APPROVED"
												? "bg-sky-400"
												: "bg-ink-300"
									}`}
								/>
								<div>
									<p className="text-sm font-medium text-ink-800">
										Payment confirmed
									</p>
									<p className="text-xs text-ink-400">
										{paidPayments[0]?.paidAt
											? formatDateTime(paidPayments[0].paidAt)
											: booking.paymentStatus === "SUCCEEDED"
												? "Paid"
												: booking.status === "APPROVED"
													? "Pay within the 24-hour window"
													: "Not paid yet"}
									</p>
								</div>
							</li>
							<li className="flex gap-3">
								<span
									className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${
										booking.status === "COMPLETED"
											? "bg-violet-500"
											: "bg-ink-300"
									}`}
								/>
								<div>
									<p className="text-sm font-medium text-ink-800">
										Stay completed
									</p>
									<p className="text-xs text-ink-400">
										{booking.status === "COMPLETED"
											? "Checked out — thank you for staying!"
											: "Marked by the manager at checkout"}
									</p>
								</div>
							</li>
						</ol>
					</div>

					<div className="rounded-2xl border border-ink-200 bg-white p-5 shadow-card">
						<h2 className="text-base font-semibold text-ink-900">
							Need help?
						</h2>
						<p className="mt-1.5 text-sm leading-relaxed text-ink-500">
							Questions about this booking? Contact the hostel manager
							{hostel?.manager?.name ? (
								<>
									{" "}
									<span className="font-medium text-ink-700">
										{hostel.manager.name}
									</span>
									{hostel.manager.phone ? ` (${hostel.manager.phone})` : ""}
								</>
							) : null}
							.
						</p>
						<ButtonLink
							href={`/hostels/${hostel?.id ?? ""}`}
							variant="outline"
							size="sm"
							className="mt-3 w-full"
						>
							View hostel page
						</ButtonLink>
					</div>
				</aside>
			</div>

			<Modal
				open={editOpen}
				onClose={() => {
					if (!isSubmitting) setEditOpen(false);
				}}
				title="Edit your application"
				description="You can change your move-in date and note while the booking is still pending."
				size="md"
				closeOnBackdrop={!isSubmitting}
				footer={
					<>
						<Button
							variant="outline"
							onClick={() => setEditOpen(false)}
							disabled={isSubmitting}
						>
							Cancel
						</Button>
						<Button
							type="submit"
							form="edit-booking-form"
							loading={isSubmitting}
						>
							Save changes
						</Button>
					</>
				}
			>
				<form
					id="edit-booking-form"
					onSubmit={handleSubmit(onEditSubmit)}
					className="space-y-4"
					noValidate
				>
					<Input
						label="Move-in date"
						type="date"
						min={getTodayInputValue()}
						required
						error={errors.moveInDate?.message}
						{...register("moveInDate")}
					/>
					<Textarea
						label="Note to manager (optional)"
						rows={4}
						placeholder="Let the manager know about your arrival time or any questions."
						error={errors.note?.message}
						{...register("note")}
					/>
					{serverError ? (
						<div
							role="alert"
							className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
						>
							{serverError}
						</div>
					) : null}
					<div className="flex items-center gap-2 rounded-xl bg-ink-50 px-3.5 py-3 text-xs text-ink-500">
						<CalendarDays className="h-4 w-4 shrink-0" />
						Changing the move-in date updates your estimated end date and end-of-stay
						plan automatically.
					</div>
				</form>
			</Modal>

			<ConfirmModal
				open={cancelOpen}
				onClose={() => setCancelOpen(false)}
				onConfirm={handleCancel}
				title="Cancel this booking?"
				description={
					<>
						<p>
							Your booking for Seat{" "}
							<span className="font-semibold text-ink-800">
								{booking.seat?.label}
							</span>{" "}
							at{" "}
							<span className="font-semibold text-ink-800">
								{hostel?.name ?? "this hostel"}
							</span>{" "}
							will be cancelled.
						</p>
						{booking.status === "APPROVED" ? (
							<p className="mt-2">
								The seat is currently reserved for you — cancelling releases it
								immediately.
							</p>
						) : null}
					</>
				}
				confirmLabel="Yes, cancel booking"
				loading={cancelling}
			/>
		</div>
	);
}
