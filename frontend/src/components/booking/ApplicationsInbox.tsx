"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ClipboardList, Info } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { BookingManageCard } from "@/components/booking/BookingManageCard";
import { Button } from "@/components/ui/Button";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Modal } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import { Select } from "@/components/ui/Select";
import { ListSkeleton } from "@/components/ui/Skeleton";
import { Textarea } from "@/components/ui/Textarea";
import { useFetch } from "@/hooks/useFetch";
import { api, getErrorMessage } from "@/lib/api";
import {
	BOOKING_STATUS_LABELS,
	BOOKING_STATUS_OPTIONS,
} from "@/lib/constants";
import {
	rejectBookingSchema,
	type RejectBookingFormValues,
} from "@/lib/validations";
import type {
	ApiEnvelope,
	Booking,
	BookingStatus,
	PaginationMeta,
} from "@/types";

const PAGE_LIMIT = 8;
type ActionType = "approve" | "reject" | "complete";

const EMPTY_COPY: Record<string, { title: string; description: string }> = {
	PENDING: {
		title: "No pending applications",
		description:
			"You are all caught up. New student applications waiting for review will appear here.",
	},
	APPROVED: {
		title: "No approved bookings awaiting payment",
		description:
			"Approved applications stay reserved for 24 hours while students complete payment.",
	},
	PAID: {
		title: "No paid bookings to complete",
		description:
			"Paid bookings appear here so you can mark them as completed when the student checks out.",
	},
	COMPLETED: {
		title: "No completed bookings yet",
		description:
			"Bookings you mark as completed after checkout will be listed here.",
	},
};

export function ApplicationsInbox({
	endpoint,
	description,
}: {
	endpoint: "/bookings/manager" | "/admin/bookings";
	description: string;
}) {
	const searchParams = useSearchParams();
	const initialStatus = searchParams.get("status") ?? "";
	const [status, setStatus] = useState<string>(
		BOOKING_STATUS_OPTIONS.includes(initialStatus as BookingStatus)
			? initialStatus
			: "",
	);
	const [page, setPage] = useState(1);

	const [approveTarget, setApproveTarget] = useState<Booking | null>(null);
	const [rejectTarget, setRejectTarget] = useState<Booking | null>(null);
	const [completeTarget, setCompleteTarget] = useState<Booking | null>(null);
	const [busy, setBusy] = useState<{
		id: string;
		action: ActionType;
	} | null>(null);

	const {
		register,
		handleSubmit,
		reset,
		formState: { errors },
	} = useForm<RejectBookingFormValues>({
		resolver: zodResolver(rejectBookingSchema),
		defaultValues: { reason: "" },
	});

	useEffect(() => {
		if (rejectTarget) {
			reset({ reason: "" });
		}
	}, [rejectTarget, reset]);

	const query = new URLSearchParams();
	query.set("page", String(page));
	query.set("limit", String(PAGE_LIMIT));
	if (status) query.set("status", status);

	const { data, meta, loading, error, refetch } = useFetch<
		Booking[],
		PaginationMeta
	>(`${endpoint}?${query.toString()}`);

	const handleApprove = async () => {
		if (!approveTarget) return;
		const target = approveTarget;
		setBusy({ id: target.id, action: "approve" });
		try {
			await api.patch<ApiEnvelope<Booking>>(`/bookings/${target.id}/approve`);
			toast.success(
				"Application approved. The seat is now reserved for the student for 24 hours.",
			);
			setApproveTarget(null);
			await refetch();
		} catch (err) {
			toast.error(getErrorMessage(err, "Could not approve this application."));
		} finally {
			setBusy(null);
		}
	};

	const handleReject = async (values: RejectBookingFormValues) => {
		if (!rejectTarget) return;
		const target = rejectTarget;
		setBusy({ id: target.id, action: "reject" });
		try {
			await api.patch<ApiEnvelope<Booking>>(`/bookings/${target.id}/reject`, {
				reason: values.reason.trim(),
			});
			toast.success("Application rejected. The student will see your reason.");
			setRejectTarget(null);
			await refetch();
		} catch (err) {
			toast.error(getErrorMessage(err, "Could not reject this application."));
		} finally {
			setBusy(null);
		}
	};

	const handleComplete = async () => {
		if (!completeTarget) return;
		const target = completeTarget;
		setBusy({ id: target.id, action: "complete" });
		try {
			await api.patch<ApiEnvelope<Booking>>(`/bookings/${target.id}/complete`);
			toast.success("Booking marked as completed. The seat is now free.");
			setCompleteTarget(null);
			await refetch();
		} catch (err) {
			toast.error(getErrorMessage(err, "Could not complete this booking."));
		} finally {
			setBusy(null);
		}
	};

	const emptyCopy = EMPTY_COPY[status] ?? {
		title: status
			? `No ${BOOKING_STATUS_LABELS[status as BookingStatus]?.toLowerCase()} bookings`
			: "No applications yet",
		description:
			"When students apply for seats at your hostels, their applications will appear here.",
	};

	return (
		<div>
			<div className="mb-5 flex items-start gap-2.5 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-3.5 text-xs leading-relaxed text-sky-900">
				<Info className="mt-0.5 h-4 w-4 shrink-0" />
				<p>{description}</p>
			</div>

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
				<p className="text-sm text-ink-500">
					{meta ? (
						<>
							<span className="font-semibold text-ink-800">{meta.total}</span>{" "}
							{meta.total === 1 ? "application" : "applications"}
							{status
								? ` · ${BOOKING_STATUS_LABELS[status as BookingStatus]}`
								: ""}
						</>
					) : loading ? (
						"Loading applications…"
					) : (
						""
					)}
				</p>
			</div>

			{loading && !data ? (
				<ListSkeleton rows={4} />
			) : error && !data ? (
				<ErrorState
					title="Could not load applications"
					message={error}
					onRetry={() => void refetch()}
				/>
			) : !data || data.length === 0 ? (
				<EmptyState
					icon={ClipboardList}
					title={emptyCopy.title}
					description={emptyCopy.description}
					action={
						status ? (
							<Button
								variant="outline"
								size="sm"
								onClick={() => {
									setStatus("");
									setPage(1);
								}}
							>
								Show all applications
							</Button>
						) : null
					}
				/>
			) : (
				<>
					<div className="space-y-4">
						{data.map((booking) => (
							<BookingManageCard
								key={booking.id}
								booking={booking}
								busyAction={
									busy?.id === booking.id ? busy.action : null
								}
								onApprove={(item) => {
									if (busy) return;
									setApproveTarget(item);
								}}
								onReject={(item) => {
									if (busy) return;
									setRejectTarget(item);
								}}
								onComplete={(item) => {
									if (busy) return;
									setCompleteTarget(item);
								}}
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
				open={Boolean(approveTarget)}
				onClose={() => setApproveTarget(null)}
				onConfirm={handleApprove}
				tone="success"
				title="Approve this application?"
				description={
					<>
						<p>
							Approving{" "}
							<span className="font-semibold text-ink-800">
								{approveTarget?.student?.name ?? "the student"}
							</span>
							&apos;s application for Seat{" "}
							<span className="font-semibold text-ink-800">
								{approveTarget?.seat?.label}
							</span>{" "}
							will reserve the seat and give them 24 hours to pay{" "}
							<span className="font-semibold text-ink-800">
								{approveTarget
									? new Intl.NumberFormat("en-US", {
											style: "currency",
											currency: "USD",
											maximumFractionDigits: 2,
										}).format(Number(approveTarget.totalAmount))
									: ""}
							</span>
							.
						</p>
						<p className="mt-2">
							Any other pending applications for this seat will be automatically
							rejected with the reason “Seat booked by another student”.
						</p>
					</>
				}
				confirmLabel="Approve application"
				loading={busy?.action === "approve"}
			/>

			<ConfirmModal
				open={Boolean(completeTarget)}
				onClose={() => setCompleteTarget(null)}
				onConfirm={handleComplete}
				tone="success"
				title="Mark this booking as completed?"
				description={
					<p>
						This confirms that{" "}
						<span className="font-semibold text-ink-800">
							{completeTarget?.student?.name ?? "the student"}
						</span>{" "}
						has checked out of Seat{" "}
						<span className="font-semibold text-ink-800">
							{completeTarget?.seat?.label}
						</span>
						. The seat will be freed and become available for new applications.
					</p>
				}
				confirmLabel="Mark as completed"
				loading={busy?.action === "complete"}
			/>

			<Modal
				open={Boolean(rejectTarget)}
				onClose={() => {
					if (!busy) setRejectTarget(null);
				}}
				title="Reject this application"
				description={`Tell ${rejectTarget?.student?.name ?? "the student"} why their application for Seat ${rejectTarget?.seat?.label ?? ""} could not be accepted.`}
				size="md"
				closeOnBackdrop={!busy}
				footer={
					<>
						<Button
							variant="outline"
							onClick={() => setRejectTarget(null)}
							disabled={Boolean(busy)}
						>
							Cancel
						</Button>
						<Button
							type="submit"
							form="reject-booking-form"
							variant="danger"
							loading={busy?.action === "reject"}
						>
							Reject with reason
						</Button>
					</>
				}
			>
				<form
					id="reject-booking-form"
					onSubmit={handleSubmit(handleReject)}
					className="space-y-4"
					noValidate
				>
					<Textarea
						label="Rejection reason"
						required
						rows={4}
						placeholder="e.g. This seat is already reserved for another student for your requested move-in date."
						hint="The student will see this reason on their booking page. Maximum 500 characters."
						error={errors.reason?.message}
						{...register("reason")}
					/>
				</form>
			</Modal>
		</div>
	);
}
