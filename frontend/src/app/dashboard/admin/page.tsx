"use client";

import {
	ArrowRight,
	BedDouble,
	Building2,
	CheckCircle2,
	ClipboardList,
	CreditCard,
	DoorOpen,
	ShieldAlert,
	TrendingUp,
	UserCog,
	Users,
	Wallet,
} from "lucide-react";
import Link from "next/link";
import { BookingStatusBreakdown } from "@/components/charts/BookingStatusBreakdown";
import { StatsChart } from "@/components/charts/StatsChart";
import {
	BookingStatusBadge,
	PaymentStatusBadge,
} from "@/components/booking/StatusBadge";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatsSkeleton } from "@/components/ui/Skeleton";
import { StatCard } from "@/components/ui/StatCard";
import { useFetch } from "@/hooks/useFetch";
import {
	formatCurrency,
	formatDate,
	formatRelativeTime,
} from "@/lib/format";
import type { AdminStats } from "@/types";

export default function AdminDashboardPage() {
	const { data: stats, loading, error, refetch } = useFetch<AdminStats>(
		"/stats/admin",
	);

	return (
		<div>
			<PageHeader
				eyebrow="Admin dashboard"
				title="Platform overview"
				description="Monitor users, hostel approvals, bookings and revenue across the whole SeatLagbe platform."
				actions={
					<>
						<ButtonLink href="/dashboard/admin/hostels" variant="outline">
							<Building2 className="h-4 w-4" />
							Review hostels
						</ButtonLink>
						<ButtonLink href="/dashboard/admin/users" variant="primary">
							<Users className="h-4 w-4" />
							Manage users
						</ButtonLink>
					</>
				}
			/>

			{loading && !stats ? (
				<div className="space-y-6">
					<StatsSkeleton count={4} />
					<StatsSkeleton count={4} />
					<StatsSkeleton count={4} />
					<div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
						<div className="h-80 animate-pulse rounded-2xl bg-white shadow-card" />
						<div className="h-80 animate-pulse rounded-2xl bg-white shadow-card" />
					</div>
				</div>
			) : error && !stats ? (
				<ErrorState
					title="Could not load platform stats"
					message={error}
					onRetry={() => void refetch()}
				/>
			) : stats ? (
				<div className="space-y-6">
					{stats.pendingHostels > 0 ? (
						<Link
							href="/dashboard/admin/hostels?approvalStatus=PENDING"
							className="flex flex-col gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3.5 text-sm text-amber-900 transition hover:border-amber-300 sm:flex-row sm:items-center sm:justify-between"
						>
							<span className="flex items-start gap-2.5">
								<ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
								<span>
									<span className="font-semibold">
										{stats.pendingHostels}{" "}
										{stats.pendingHostels === 1 ? "hostel is" : "hostels are"}{" "}
										waiting for approval.
									</span>{" "}
									Review them so students can discover and book them.
								</span>
							</span>
							<span className="inline-flex shrink-0 items-center gap-1 font-semibold">
								Review now
								<ArrowRight className="h-4 w-4" />
							</span>
						</Link>
					) : null}

					<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
						<StatCard
							label="Total users"
							value={stats.totalUsers}
							icon={Users}
							hint={`${stats.students} students · ${stats.managers} managers · ${stats.admins} admins`}
							tone="brand"
							href="/dashboard/admin/users"
						/>
						<StatCard
							label="Total hostels"
							value={stats.totalHostels}
							icon={Building2}
							hint={`${stats.pendingHostels} pending approval`}
							tone="blue"
							href="/dashboard/admin/hostels"
						/>
						<StatCard
							label="Total rooms / seats"
							value={`${stats.totalRooms} / ${stats.totalSeats}`}
							icon={BedDouble}
							hint={`${stats.totalRooms} rooms · ${stats.totalSeats} seats`}
							tone="slate"
						/>
						<StatCard
							label="Total revenue"
							value={formatCurrency(stats.totalRevenue)}
							icon={Wallet}
							hint={`${stats.totalPayments} payment records`}
							tone="brand"
							href="/dashboard/admin/payments"
						/>
						<StatCard
							label="Students"
							value={stats.students}
							icon={UserCog}
							hint="Registered student accounts"
							tone="brand"
						/>
						<StatCard
							label="Managers"
							value={stats.managers}
							icon={Building2}
							hint="Hostel manager accounts"
							tone="blue"
						/>
						<StatCard
							label="Total bookings"
							value={stats.totalBookings}
							icon={ClipboardList}
							hint="All applications across statuses"
							tone="amber"
							href="/dashboard/admin/bookings"
						/>
						<StatCard
							label="Admins"
							value={stats.admins}
							icon={CheckCircle2}
							hint="Platform administrators"
							tone="purple"
						/>
					</div>

					<div className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
						<section className="rounded-2xl border border-ink-200 bg-white p-5 shadow-card sm:p-6">
							<div className="flex items-start justify-between gap-3">
								<div>
									<h2 className="text-base font-semibold text-ink-900">
										Revenue &amp; bookings per month
									</h2>
									<p className="mt-1 text-xs text-ink-500">
										Successful payment earnings against total booking volume.
									</p>
								</div>
								<span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
									<TrendingUp className="h-5 w-5" />
								</span>
							</div>
							<div className="mt-4">
								<StatsChart data={stats.chart} />
							</div>
						</section>

						<section className="rounded-2xl border border-ink-200 bg-white p-5 shadow-card sm:p-6">
							<h2 className="text-base font-semibold text-ink-900">
								Bookings by status
							</h2>
							<p className="mt-1 text-xs text-ink-500">
								Platform-wide distribution of all applications.
							</p>
							<div className="mt-5">
								<BookingStatusBreakdown counts={stats.bookingsByStatus} />
							</div>
						</section>
					</div>

					<div className="grid gap-6 xl:grid-cols-2">
						<section className="rounded-2xl border border-ink-200 bg-white p-5 shadow-card sm:p-6">
							<div className="flex items-center justify-between gap-3">
								<h2 className="text-base font-semibold text-ink-900">
									Recent bookings
								</h2>
								<Link
									href="/dashboard/admin/bookings"
									className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:text-brand-800"
								>
									View all
									<ArrowRight className="h-4 w-4" />
								</Link>
							</div>
							{stats.recentBookings.length === 0 ? (
								<div className="mt-4">
									<EmptyState
										className="!py-8"
										icon={ClipboardList}
										title="No bookings yet"
										description="Student applications across all hostels will appear here."
									/>
								</div>
							) : (
								<ul className="mt-4 divide-y divide-ink-100">
									{stats.recentBookings.map((booking) => (
										<li
											key={booking.id}
											className="flex flex-wrap items-start justify-between gap-2 py-3 first:pt-0 last:pb-0"
										>
											<div className="min-w-0">
												<p className="truncate text-sm font-semibold text-ink-900">
													{booking.student?.name ?? "Student"}
													<span className="font-normal text-ink-400"> · </span>
													<span className="font-medium text-ink-600">
														{booking.seat?.room?.hostel?.name ?? "Hostel"}
													</span>
												</p>
												<p className="mt-0.5 text-xs text-ink-500">
													Room {booking.seat?.room?.roomNumber ?? "—"} · Seat{" "}
													{booking.seat?.label ?? "—"} · Move-in{" "}
													{formatDate(booking.moveInDate)}
												</p>
												<p className="mt-0.5 text-[11px] text-ink-400">
													{formatRelativeTime(booking.createdAt)}
												</p>
											</div>
											<div className="flex flex-col items-end gap-1">
												<BookingStatusBadge status={booking.status} />
												<span className="text-xs font-semibold text-ink-700">
													{formatCurrency(booking.totalAmount)}
												</span>
											</div>
										</li>
									))}
								</ul>
							)}
						</section>

						<section className="rounded-2xl border border-ink-200 bg-white p-5 shadow-card sm:p-6">
							<div className="flex items-center justify-between gap-3">
								<h2 className="text-base font-semibold text-ink-900">
									Recent payments
								</h2>
								<Link
									href="/dashboard/admin/payments"
									className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:text-brand-800"
								>
									View all
									<ArrowRight className="h-4 w-4" />
								</Link>
							</div>
							{stats.recentPayments.length === 0 ? (
								<div className="mt-4">
									<EmptyState
										className="!py-8"
										icon={CreditCard}
										title="No payments yet"
										description="Stripe checkout attempts and successful payments will appear here."
									/>
								</div>
							) : (
								<ul className="mt-4 divide-y divide-ink-100">
									{stats.recentPayments.map((payment) => (
										<li
											key={payment.id}
											className="flex flex-wrap items-start justify-between gap-2 py-3 first:pt-0 last:pb-0"
										>
											<div className="min-w-0">
												<p className="truncate text-sm font-semibold text-ink-900">
													{payment.booking?.student?.name ?? "Student"}
													<span className="font-normal text-ink-400"> · </span>
													<span className="font-medium text-ink-600">
														{payment.booking?.seat?.room?.hostel?.name ??
															"Hostel"}
													</span>
												</p>
												<p className="mt-0.5 text-xs text-ink-500">
													Seat {payment.booking?.seat?.label ?? "—"} ·{" "}
													{formatRelativeTime(payment.createdAt)}
												</p>
											</div>
											<div className="flex flex-col items-end gap-1">
												<PaymentStatusBadge status={payment.status} />
												<span className="text-xs font-semibold text-ink-700">
													{formatCurrency(payment.amount)}
												</span>
											</div>
										</li>
									))}
								</ul>
							)}
						</section>
					</div>

					<div className="grid gap-4 sm:grid-cols-3">
						<Link
							href="/dashboard/admin/users"
							className="flex items-center gap-3 rounded-2xl border border-ink-200 bg-white p-4 shadow-card transition hover:border-brand-200 hover:shadow-card-hover"
						>
							<span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
								<Users className="h-5 w-5" />
							</span>
							<div>
								<p className="text-sm font-semibold text-ink-900">
									User management
								</p>
								<p className="text-xs text-ink-500">
									Roles, blocking and search
								</p>
							</div>
						</Link>
						<Link
							href="/dashboard/admin/hostels"
							className="flex items-center gap-3 rounded-2xl border border-ink-200 bg-white p-4 shadow-card transition hover:border-brand-200 hover:shadow-card-hover"
						>
							<span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
								<Building2 className="h-5 w-5" />
							</span>
							<div>
								<p className="text-sm font-semibold text-ink-900">
									Hostel approvals
								</p>
								<p className="text-xs text-ink-500">
									Approve, feature, deactivate
								</p>
							</div>
						</Link>
						<Link
							href="/dashboard/admin/payments"
							className="flex items-center gap-3 rounded-2xl border border-ink-200 bg-white p-4 shadow-card transition hover:border-brand-200 hover:shadow-card-hover"
						>
							<span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
								<DoorOpen className="h-5 w-5" />
							</span>
							<div>
								<p className="text-sm font-semibold text-ink-900">
									Payments &amp; revenue
								</p>
								<p className="text-xs text-ink-500">
									All Stripe payment records
								</p>
							</div>
						</Link>
					</div>
				</div>
			) : null}
		</div>
	);
}
