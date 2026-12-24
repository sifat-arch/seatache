"use client";

import {
	ArrowRight,
	CalendarCheck,
	ClipboardList,
	Clock3,
	CreditCard,
	Search,
	Wallet,
} from "lucide-react";
import Link from "next/link";
import { BookingCard } from "@/components/booking/BookingCard";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { PageHeader } from "@/components/ui/PageHeader";
import { ListSkeleton, StatsSkeleton } from "@/components/ui/Skeleton";
import { StatCard } from "@/components/ui/StatCard";
import { useAuth } from "@/context/AuthContext";
import { useFetch } from "@/hooks/useFetch";
import { formatCurrency } from "@/lib/format";
import type { StudentStats } from "@/types";

const quickLinks = [
	{
		href: "/hostels",
		label: "Find a hostel",
		description: "Browse verified hostels with live seat availability.",
		icon: Search,
	},
	{
		href: "/dashboard/student/bookings",
		label: "My bookings",
		description: "Track applications, pay for approved seats and view receipts.",
		icon: CalendarCheck,
	},
	{
		href: "/dashboard/profile",
		label: "Edit profile",
		description: "Keep your phone, university and avatar up to date.",
		icon: ClipboardList,
	},
];

export default function StudentDashboardPage() {
	const { user } = useAuth();
	const { data: stats, loading, error, refetch } = useFetch<StudentStats>(
		"/stats/student",
	);

	return (
		<div>
			<PageHeader
				eyebrow="Student dashboard"
				title={`Welcome back${user?.name ? `, ${user.name.split(" ")[0]}` : ""}`}
				description="Here is a quick overview of your hostel applications, active seat and payments."
				actions={
					<ButtonLink href="/hostels" variant="primary">
						<Search className="h-4 w-4" />
						Browse hostels
					</ButtonLink>
				}
			/>

			{loading && !stats ? (
				<div className="space-y-6">
					<StatsSkeleton />
					<div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
						<ListSkeleton rows={1} />
						<div className="rounded-2xl border border-ink-200 bg-white p-5 shadow-card">
							<div className="h-5 w-32 animate-pulse rounded bg-ink-200" />
							<div className="mt-4 space-y-3">
								<div className="h-16 animate-pulse rounded-xl bg-ink-100" />
								<div className="h-16 animate-pulse rounded-xl bg-ink-100" />
								<div className="h-16 animate-pulse rounded-xl bg-ink-100" />
							</div>
						</div>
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
							label="Total applications"
							value={stats.totalApplications}
							icon={ClipboardList}
							hint="All-time hostel applications"
							tone="brand"
						/>
						<StatCard
							label="Pending review"
							value={stats.pendingApplications}
							icon={Clock3}
							hint="Waiting for manager approval"
							tone="amber"
						/>
						<StatCard
							label="Total paid"
							value={formatCurrency(stats.totalPaid)}
							icon={Wallet}
							hint="Successful payments"
							tone="brand"
						/>
						<StatCard
							label="Total bookings"
							value={stats.totalBookings}
							icon={CalendarCheck}
							hint="Across all statuses"
							tone="blue"
						/>
					</div>

					<div className="grid gap-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
						<section>
							<div className="mb-3 flex items-center justify-between gap-2">
								<h2 className="text-lg font-bold tracking-tight text-ink-900">
									Active booking
								</h2>
								{stats.activeBooking ? (
									<Link
										href={`/dashboard/student/bookings/${stats.activeBooking.id}`}
										className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:text-brand-800"
									>
										View details
										<ArrowRight className="h-4 w-4" />
									</Link>
								) : null}
							</div>
							{stats.activeBooking ? (
								<BookingCard
									booking={stats.activeBooking}
									href={`/dashboard/student/bookings/${stats.activeBooking.id}`}
								/>
							) : (
								<EmptyState
									icon={CalendarCheck}
									title="No active booking right now"
									description="When a manager approves your application, your seat will be reserved here while you complete payment."
									action={
										<ButtonLink href="/hostels" variant="primary" size="sm">
											<Search className="h-4 w-4" />
											Find a hostel
										</ButtonLink>
									}
								/>
							)}

							<div className="mt-6">
								<div className="mb-3 flex items-center justify-between gap-2">
									<h2 className="text-lg font-bold tracking-tight text-ink-900">
										Recent applications
									</h2>
									<Link
										href="/dashboard/student/bookings"
										className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:text-brand-800"
									>
										All bookings
										<ArrowRight className="h-4 w-4" />
									</Link>
								</div>
								{stats.recentBookings.length === 0 ? (
									<EmptyState
										icon={ClipboardList}
										title="You have not applied yet"
										description="Browse hostels, pick an available seat and submit your first application."
									/>
								) : (
									<div className="space-y-3">
										{stats.recentBookings.slice(0, 4).map((booking) => (
											<BookingCard
												key={booking.id}
												booking={booking}
												href={`/dashboard/student/bookings/${booking.id}`}
											/>
										))}
									</div>
								)}
							</div>
						</section>

						<aside className="space-y-4">
							<div className="rounded-2xl border border-ink-200 bg-white p-5 shadow-card">
								<h2 className="text-base font-semibold text-ink-900">
									Quick links
								</h2>
								<div className="mt-3 space-y-2">
									{quickLinks.map((link) => {
										const Icon = link.icon;
										return (
											<Link
												key={link.href}
												href={link.href}
												className="group flex items-start gap-3 rounded-xl border border-ink-200 p-3 transition hover:border-brand-300 hover:bg-brand-50/50"
											>
												<span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700 group-hover:bg-brand-100">
													<Icon className="h-4 w-4" />
												</span>
												<span className="min-w-0">
													<span className="flex items-center gap-1 text-sm font-semibold text-ink-900">
														{link.label}
														<ArrowRight className="h-3.5 w-3.5 text-ink-400 transition group-hover:translate-x-0.5 group-hover:text-brand-700" />
													</span>
													<span className="mt-0.5 block text-xs leading-relaxed text-ink-500">
														{link.description}
													</span>
												</span>
											</Link>
										);
									})}
								</div>
							</div>

							<div className="rounded-2xl border border-sky-200 bg-sky-50 p-5">
								<div className="flex items-center gap-2 text-sm font-semibold text-sky-900">
									<CreditCard className="h-4 w-4" />
									How payment works
								</div>
								<ol className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-sky-800">
									<li>1. Apply for an available seat — it is free.</li>
									<li>2. Wait for the manager to approve your application.</li>
									<li>3. Pay within 24 hours through Stripe Checkout.</li>
									<li>4. Your seat is confirmed once payment is verified.</li>
								</ol>
							</div>
						</aside>
					</div>
				</div>
			) : null}
		</div>
	);
}
