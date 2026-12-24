"use client";

import { CalendarX2, Eye, Wallet } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { BookingCard } from "@/components/booking/BookingCard";
import { Button } from "@/components/ui/Button";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { PageHeader } from "@/components/ui/PageHeader";
import { Pagination } from "@/components/ui/Pagination";
import { Select } from "@/components/ui/Select";
import { ListSkeleton } from "@/components/ui/Skeleton";
import { useCheckout } from "@/hooks/useCheckout";
import { useFetch } from "@/hooks/useFetch";
import { api, getErrorMessage } from "@/lib/api";
import {
	BOOKING_STATUS_LABELS,
	BOOKING_STATUS_OPTIONS,
} from "@/lib/constants";
import { formatCurrency } from "@/lib/format";
import type {
	ApiEnvelope,
	Booking,
	BookingStatus,
	PaginationMeta,
} from "@/types";

const PAGE_LIMIT = 8;

export default function StudentBookingsPage() {
	const router = useRouter();
	const [status, setStatus] = useState<string>("");
	const [page, setPage] = useState(1);
	const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
	const [cancelling, setCancelling] = useState(false);
	const { payNow, payingId } = useCheckout();

	const query = new URLSearchParams();
	query.set("page", String(page));
	query.set("limit", String(PAGE_LIMIT));
	if (status) query.set("status", status);

	const { data, meta, loading, error, refetch } = useFetch<
		Booking[],
		PaginationMeta
	>(`/bookings/my?${query.toString()}`);

	const totalPaid = (data ?? [])
		.filter((booking) => booking.paymentStatus === "SUCCEEDED")
		.reduce((sum, booking) => sum + Number(booking.totalAmount), 0);

	const handleConfirmCancel = async () => {
		if (!cancelTarget) return;
		setCancelling(true);
		try {
			await api.patch<ApiEnvelope<Booking>>(
				`/bookings/${cancelTarget.id}/cancel`,
			);
			toast.success("Your booking has been cancelled.");
			setCancelTarget(null);
			await refetch();
		} catch (err) {
			toast.error(getErrorMessage(err, "Could not cancel this booking."));
		} finally {
			setCancelling(false);
		}
	};

	return (
		<div>
			<PageHeader
				eyebrow="Student"
				title="My bookings"
				description="Track every application, pay for approved seats before the deadline, and print receipts for confirmed stays."
			/>

			<div className="mb-5 flex flex-col gap-3 rounded-2xl border border-ink-200 bg-white p-4 shadow-card sm:flex-row sm:items-end sm:justify-between">
				<Select
					label="Filter by status"
					value={status}
					onChange={(event) => {
						setStatus(event.target.value);
						setPage(1);
					}}
					containerClassName="w-full sm:w-56"
				>
					<option value="">All statuses</option>
					{BOOKING_STATUS_OPTIONS.map((item: BookingStatus) => (
						<option key={item} value={item}>
							{BOOKING_STATUS_LABELS[item]}
						</option>
					))}
				</Select>
				<p className="text-xs text-ink-500">
					{meta ? (
						<>
							Showing{" "}
							<span className="font-semibold text-ink-800">
								{data?.length ?? 0}
							</span>{" "}
							of <span className="font-semibold text-ink-800">{meta.total}</span>{" "}
							bookings
							{totalPaid > 0 ? (
								<>
									{" "}
									· paid on this page{" "}
									<span className="font-semibold text-emerald-700">
										{formatCurrency(totalPaid)}
									</span>
								</>
							) : null}
						</>
					) : (
						"Loading…"
					)}
				</p>
			</div>

			{loading && !data ? (
				<ListSkeleton rows={4} />
			) : error && !data ? (
				<ErrorState
					title="Could not load your bookings"
					message={error}
					onRetry={() => void refetch()}
				/>
			) : !data || data.length === 0 ? (
				<EmptyState
					icon={CalendarX2}
					title={status ? "No bookings with this status" : "No bookings yet"}
					description={
						status
							? "Try a different status filter to see more of your applications."
							: "Once you apply for a seat at a hostel, your applications will appear here."
					}
				/>
			) : (
				<>
					<div className="space-y-4">
						{data.map((booking) => (
							<BookingCard
								key={booking.id}
								booking={booking}
								href={`/dashboard/student/bookings/${booking.id}`}
								actions={
									<>
										<Button
											variant="outline"
											size="sm"
											onClick={() =>
												router.push(
													`/dashboard/student/bookings/${booking.id}`,
												)
											}
										>
											<Eye className="h-3.5 w-3.5" />
											View details
										</Button>
										{booking.status === "APPROVED" ? (
											<Button
												variant="success"
												size="sm"
												loading={payingId === booking.id}
												disabled={
													payingId !== null && payingId !== booking.id
												}
												onClick={() => void payNow(booking.id)}
											>
												<Wallet className="h-3.5 w-3.5" />
												Pay now
											</Button>
										) : null}
										{booking.status === "PENDING" ||
										booking.status === "APPROVED" ? (
											<Button
												variant="ghost"
												size="sm"
												className="text-rose-600 hover:bg-rose-50"
												onClick={() => setCancelTarget(booking)}
											>
												Cancel
											</Button>
										) : null}
									</>
								}
							/>
						))}
					</div>
					<Pagination
						className="mt-8"
						page={meta?.page ?? page}
						totalPages={meta?.totalPages ?? 1}
						onPageChange={(nextPage) => {
							setPage(nextPage);
							window.scrollTo({ top: 0, behavior: "smooth" });
						}}
					/>
				</>
			)}

			<ConfirmModal
				open={Boolean(cancelTarget)}
				onClose={() => setCancelTarget(null)}
				onConfirm={handleConfirmCancel}
				title="Cancel this booking?"
				description={
					<>
						<p>
							This will cancel your application for{" "}
							<span className="font-semibold text-ink-800">
								{cancelTarget?.seat?.room?.hostel?.name ?? "this hostel"}
							</span>{" "}
							(Seat {cancelTarget?.seat?.label}).
						</p>
						<p className="mt-2">
							{cancelTarget?.status === "APPROVED"
								? "The reserved seat will be released immediately and you will need to apply again if you change your mind."
								: "You can always submit a new application for an available seat later."}
						</p>
					</>
				}
				confirmLabel="Yes, cancel booking"
				loading={cancelling}
			/>
		</div>
	);
}
