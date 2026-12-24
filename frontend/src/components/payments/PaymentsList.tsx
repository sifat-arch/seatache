"use client";

import { CreditCard, ReceiptText } from "lucide-react";
import { useState } from "react";
import { PaymentStatusBadge } from "@/components/booking/StatusBadge";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Pagination } from "@/components/ui/Pagination";
import { Select } from "@/components/ui/Select";
import { ListSkeleton } from "@/components/ui/Skeleton";
import { useFetch } from "@/hooks/useFetch";
import {
	PAYMENT_STATUS_LABELS,
	PAYMENT_STATUS_OPTIONS,
} from "@/lib/constants";
import {
	formatCurrency,
	formatDate,
	formatDateTime,
	truncate,
} from "@/lib/format";
import type {
	PaymentListMeta,
	PaymentStatus,
	PaymentWithBooking,
} from "@/types";

const PAGE_LIMIT = 10;

export function PaymentsList({
	endpoint,
	scopeLabel,
}: {
	endpoint: "/payments/manager" | "/admin/payments";
	scopeLabel: string;
}) {
	const [status, setStatus] = useState("");
	const [page, setPage] = useState(1);

	const query = new URLSearchParams();
	query.set("page", String(page));
	query.set("limit", String(PAGE_LIMIT));
	if (status) query.set("status", status);

	const { data, meta, loading, error, refetch } = useFetch<
		PaymentWithBooking[],
		PaymentListMeta
	>(`${endpoint}?${query.toString()}`);

	const summary = (() => {
		const payments = data ?? [];
		const successful = payments.filter(
			(payment) => payment.status === "SUCCEEDED",
		);
		const successfulTotal = successful.reduce(
			(sum, payment) => sum + Number(payment.amount),
			0,
		);
		return { count: successful.length, total: successfulTotal };
	})();

	return (
		<div>
			<div className="mb-5 grid gap-4 sm:grid-cols-2">
				<div className="rounded-2xl border border-ink-200 bg-white p-5 shadow-card">
					<div className="flex items-start justify-between gap-4">
						<div>
							<p className="text-xs font-semibold uppercase tracking-wide text-ink-500">
								Total revenue
							</p>
							<p className="mt-1.5 text-2xl font-bold tracking-tight text-ink-900">
								{loading && !meta
									? "…"
									: formatCurrency(meta?.totalRevenue ?? 0)}
							</p>
							<p className="mt-1 text-xs text-ink-500">
								{status
									? `Sum of successful payments (${PAYMENT_STATUS_LABELS[status as PaymentStatus] ?? status} filter applied to list)`
									: `All successful payments for ${scopeLabel}`}
							</p>
						</div>
						<span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
							<CreditCard className="h-5 w-5" />
						</span>
					</div>
				</div>
				<div className="rounded-2xl border border-ink-200 bg-white p-5 shadow-card">
					<div className="flex items-start justify-between gap-4">
						<div>
							<p className="text-xs font-semibold uppercase tracking-wide text-ink-500">
								Payments on this page
							</p>
							<p className="mt-1.5 text-2xl font-bold tracking-tight text-ink-900">
								{data?.length ?? 0}
							</p>
							<p className="mt-1 text-xs text-ink-500">
								{summary.count} succeeded · {formatCurrency(summary.total)} on this
								page
							</p>
						</div>
						<span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
							<ReceiptText className="h-5 w-5" />
						</span>
					</div>
				</div>
			</div>

			<div className="mb-4 flex flex-col gap-3 rounded-2xl border border-ink-200 bg-white p-4 shadow-card sm:flex-row sm:items-end sm:justify-between">
				<Select
					label="Payment status"
					value={status}
					onChange={(event) => {
						setStatus(event.target.value);
						setPage(1);
					}}
					containerClassName="w-full sm:w-56"
				>
					<option value="">All statuses</option>
					{PAYMENT_STATUS_OPTIONS.map((item: PaymentStatus) => (
						<option key={item} value={item}>
							{PAYMENT_STATUS_LABELS[item]}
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
							payments
						</>
					) : loading ? (
						"Loading payments…"
					) : (
						""
					)}
				</p>
			</div>

			{loading && !data ? (
				<ListSkeleton rows={4} />
			) : error && !data ? (
				<ErrorState
					title="Could not load payments"
					message={error}
					onRetry={() => void refetch()}
				/>
			) : !data || data.length === 0 ? (
				<EmptyState
					icon={CreditCard}
					title={status ? "No payments with this status" : "No payments yet"}
					description={
						status
							? "Try a different status filter to see more payment records."
							: "Payments will appear here as soon as students start checking out for approved bookings."
					}
				/>
			) : (
				<>
					<div className="overflow-hidden rounded-2xl border border-ink-200 bg-white shadow-card">
						<div className="overflow-x-auto">
							<table className="w-full min-w-[900px] text-left text-sm">
								<thead className="bg-ink-50 text-[11px] uppercase tracking-wide text-ink-500">
									<tr>
										<th className="px-4 py-3 font-semibold">Date</th>
										<th className="px-4 py-3 font-semibold">Student</th>
										<th className="px-4 py-3 font-semibold">Hostel</th>
										<th className="px-4 py-3 font-semibold">Seat</th>
										<th className="px-4 py-3 font-semibold">Amount</th>
										<th className="px-4 py-3 font-semibold">Status</th>
										<th className="px-4 py-3 font-semibold">Stripe session</th>
									</tr>
								</thead>
								<tbody className="divide-y divide-ink-100">
									{data.map((payment) => {
										const booking = payment.booking;
										const hostel = booking?.seat?.room?.hostel;
										return (
											<tr key={payment.id} className="align-top hover:bg-ink-50/50">
												<td className="whitespace-nowrap px-4 py-3.5">
													<p className="font-medium text-ink-800">
														{formatDate(payment.paidAt ?? payment.createdAt)}
													</p>
													<p className="text-[11px] text-ink-400">
														{formatDateTime(payment.createdAt)}
													</p>
												</td>
												<td className="px-4 py-3.5">
													<p className="font-medium text-ink-900">
														{booking?.student?.name ?? "Student"}
													</p>
													<p className="text-xs text-ink-500">
														{booking?.student?.email ?? "—"}
													</p>
													{booking?.student?.phone ? (
														<p className="text-xs text-ink-400">
															{booking.student.phone}
														</p>
													) : null}
												</td>
												<td className="px-4 py-3.5">
													<p className="font-medium text-ink-900">
														{hostel?.name ?? "Hostel"}
													</p>
													<p className="text-xs text-ink-500">
														{hostel ? `${hostel.area}, ${hostel.city}` : "—"}
													</p>
												</td>
												<td className="whitespace-nowrap px-4 py-3.5 text-ink-600">
													Room {booking?.seat?.room?.roomNumber ?? "—"} · Seat{" "}
													<span className="font-semibold text-ink-800">
														{booking?.seat?.label ?? "—"}
													</span>
												</td>
												<td className="whitespace-nowrap px-4 py-3.5 font-semibold text-ink-900">
													{formatCurrency(payment.amount)}
												</td>
												<td className="px-4 py-3.5">
													<PaymentStatusBadge status={payment.status} />
												</td>
												<td className="px-4 py-3.5">
													<code
														className="rounded-md bg-ink-100 px-1.5 py-0.5 text-[11px] text-ink-600"
														title={payment.stripeSessionId}
													>
														{truncate(payment.stripeSessionId, 22)}
													</code>
												</td>
											</tr>
										);
									})}
								</tbody>
							</table>
						</div>
					</div>
					<Pagination
						className="mt-6"
						page={meta?.page ?? page}
						totalPages={meta?.totalPages ?? 1}
						onPageChange={(nextPage) => {
							setPage(nextPage);
							window.scrollTo({ top: 0, behavior: "smooth" });
						}}
					/>
				</>
			)}
		</div>
	);
}
