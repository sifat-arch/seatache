"use client";

import {
	ArrowRight,
	BedDouble,
	Building2,
	CheckCircle2,
	Clock3,
	DoorOpen,
	TrendingUp,
	Wallet,
	Wrench,
} from "lucide-react";
import Link from "next/link";
import { BookingStatusBreakdown } from "@/components/charts/BookingStatusBreakdown";
import { StatsChart } from "@/components/charts/StatsChart";
import { BookingStatusBadge } from "@/components/booking/StatusBadge";
import { ApprovalBadge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { PageHeader } from "@/components/ui/PageHeader";
import { ListSkeleton, StatsSkeleton } from "@/components/ui/Skeleton";
import { StatCard } from "@/components/ui/StatCard";
import { useAuth } from "@/context/AuthContext";
import { useFetch } from "@/hooks/useFetch";
import { formatCurrency, formatDate, formatRelativeTime } from "@/lib/format";
import type { ManagerStats } from "@/types";

export default function ManagerDashboardPage() {
	const { user } = useAuth();
	const { data: stats, loading, error, refetch } = useFetch<ManagerStats>(
		"/stats/manager",
	);

	return (
		<div>
			<PageHeader
				eyebrow="Manager dashboard"
				title={`Welcome back${user?.name ? `, ${user.name.split(" ")[0]}` : ""}`}
				description="Track your hostels, seat occupancy, pending applications and earnings at a glance."
				actions={
					<>
						<ButtonLink
							href="/dashboard/manager/bookings"
							variant="outline"
						>
							<Clock3 className="h-4 w-4" />
							Applications
						</ButtonLink>
						<ButtonLink
							href="/dashboard/manager/hostels/new"
							variant="primary"
						>
							<Building2 className="h-4 w-4" />
							Add hostel
						</ButtonLink>
					</>
				}
			/>

			{loading && !stats ? (
				<div className="space-y-6">
					<StatsSkeleton count={4} />
					<StatsSkeleton count={4} />
					<div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
						<div className="h-80 animate-pulse rounded-2xl bg-white shadow-card" />
						<div className="h-80 animate-pulse rounded-2xl bg-white shadow-card" />
					</div>
				</div>
			) : error && !stats ? (
				<ErrorState
					title="Could not load your dashboard"
					message={error}
					onRetry={() => void refetch()}
				/>
			) : stats ? (
				<div className="space-y-6">
					<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
						<StatCard
							label="My hostels"
							value={stats.totalHostels}
							icon={Building2}
							hint={`${stats.totalRooms} rooms in total`}
							tone="brand"
						/>
						<StatCard
							label="Total seats"
							value={stats.totalSeats}
							icon={BedDouble}
							hint={`${stats.availableSeats} available · ${stats.reservedSeats} reserved`}
							tone="blue"
						/>
						<StatCard
							label="Occupied seats"
							value={stats.occupiedSeats}
							icon={CheckCircle2}
							hint={`${stats.maintenanceSeats} under maintenance`}
							tone="purple"
						/>
						<StatCard
							label="Pending applications"
							value={stats.pendingApplications}
							icon={Clock3}
							hint="Waiting for your review"
							tone="amber"
							href="/dashboard/manager/bookings?status=PENDING"
						/>
						<StatCard
							label="Total earnings"
							value={formatCurrency(stats.totalEarnings)}
							icon={Wallet}
							hint="Sum of successful payments"
							tone="brand"
							href="/dashboard/manager/payments"
						/>
						<StatCard
							label="Available seats"
							value={stats.availableSeats}
							icon={DoorOpen}
							hint="Open for new applications"
							tone="blue"
						/>
						<StatCard
							label="Reserved seats"
							value={stats.reservedSeats}
							icon={Clock3}
							hint="Awaiting student payment"
							tone="amber"
						/>
						<StatCard
							label="Under maintenance"
							value={stats.maintenanceSeats}
							icon={Wrench}
							hint="Temporarily unavailable"
							tone="slate"
						/>
					</div>

					<div className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
						<section className="rounded-2xl border border-ink-200 bg-white p-5 shadow-card sm:p-6">
							<div className="flex items-start justify-between gap-3">
								<div>
									<h2 className="text-base font-semibold text-ink-900">
										Earnings &amp; bookings
									</h2>
									<p className="mt-1 text-xs text-ink-500">
										Monthly successful payment earnings and booking activity.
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
								Distribution of applications across your hostels.
							</p>
							<div className="mt-5">
								<BookingStatusBreakdown counts={stats.bookingsByStatus} />
							</div>
						</section>
					</div>

					<div className="grid gap-6 lg:grid-cols-2">
						<section className="rounded-2xl border border-ink-200 bg-white p-5 shadow-card sm:p-6">
							<div className="flex items-center justify-between gap-3">
								<h2 className="text-base font-semibold text-ink-900">
									My hostels
								</h2>
								<Link
									href="/dashboard/manager/hostels"
									className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:text-brand-800"
								>
									Manage
									<ArrowRight className="h-4 w-4" />
								</Link>
							</div>
							{stats.myHostels.length === 0 ? (
								<div className="mt-4">
									<EmptyState
										className="!py-8"
										icon={Building2}
										title="No hostels yet"
										description="Create your first hostel listing. It will be reviewed by an admin before going live."
										action={
											<ButtonLink
												href="/dashboard/manager/hostels/new"
												size="sm"
											>
												Add your first hostel
											</ButtonLink>
										}
									/>
								</div>
							) : (
								<ul className="mt-4 divide-y divide-ink-100">
									{stats.myHostels.map((hostel) => (
										<li
											key={hostel.id}
											className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0"
										>
											<div className="min-w-0">
												<p className="truncate text-sm font-semibold text-ink-900">
													{hostel.name}
												</p>
												<p className="text-xs text-ink-500">
													{hostel.area}, {hostel.city}
													{hostel.isFeatured ? " · Featured" : ""}
													{!hostel.isActive ? " · Deactivated" : ""}
												</p>
											</div>
											<div className="flex items-center gap-2">
												<ApprovalBadge status={hostel.approvalStatus} />
												<Link
													href={`/dashboard/manager/hostels/${hostel.id}/rooms`}
													className="rounded-lg border border-ink-200 px-2.5 py-1.5 text-xs font-semibold text-ink-700 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-800"
												>
													Rooms
												</Link>
											</div>
										</li>
									))}
								</ul>
							)}
						</section>

						<section className="rounded-2xl border border-ink-200 bg-white p-5 shadow-card sm:p-6">
							<div className="flex items-center justify-between gap-3">
								<h2 className="text-base font-semibold text-ink-900">
									Recent applications
								</h2>
								<Link
									href="/dashboard/manager/bookings"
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
										icon={Clock3}
										title="No applications yet"
										description="Once students apply for seats at your hostels, their applications will show up here."
									/>
								</div>
							) : (
								<ul className="mt-4 divide-y divide-ink-100">
									{stats.recentBookings.map((booking) => (
										<li key={booking.id} className="py-3 first:pt-0 last:pb-0">
											<div className="flex flex-wrap items-start justify-between gap-2">
												<div className="min-w-0">
													<p className="truncate text-sm font-semibold text-ink-900">
														{booking.student?.name ?? "Student"}
													</p>
													<p className="mt-0.5 text-xs text-ink-500">
														{booking.seat?.room?.hostel?.name ?? "Hostel"} · Room{" "}
														{booking.seat?.room?.roomNumber ?? "—"} · Seat{" "}
														{booking.seat?.label ?? "—"}
													</p>
													<p className="mt-0.5 text-[11px] text-ink-400">
														Move-in {formatDate(booking.moveInDate)} ·{" "}
														{formatRelativeTime(booking.createdAt)}
													</p>
												</div>
												<div className="flex flex-col items-end gap-1">
													<BookingStatusBadge status={booking.status} />
													<span className="text-xs font-semibold text-ink-700">
														{formatCurrency(booking.totalAmount)}
													</span>
												</div>
											</div>
										</li>
									))}
								</ul>
							)}
						</section>
					</div>
				</div>
			) : (
				<ListSkeleton rows={2} />
			)}
		</div>
	);
}
