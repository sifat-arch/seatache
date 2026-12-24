"use client";

import {
	BedDouble,
	Building2,
	DoorOpen,
	MapPin,
	Pencil,
	Plus,
	Trash2,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { ApprovalBadge, Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { PageHeader } from "@/components/ui/PageHeader";
import { ListSkeleton } from "@/components/ui/Skeleton";
import { useFetch } from "@/hooks/useFetch";
import { api, getErrorMessage } from "@/lib/api";
import { formatCurrency } from "@/lib/format";
import type { ApiEnvelope, HostelManaged } from "@/types";

export default function ManagerHostelsPage() {
	const { data, loading, error, refetch } = useFetch<HostelManaged[]>(
		"/hostels/my",
	);
	const [deleteTarget, setDeleteTarget] = useState<HostelManaged | null>(null);
	const [deleting, setDeleting] = useState(false);

	const handleDelete = async () => {
		if (!deleteTarget) return;
		setDeleting(true);
		try {
			const response = await api.delete<
				ApiEnvelope<{ deleted: boolean; archived: boolean }>
			>(`/hostels/${deleteTarget.id}`);
			const result = response.data.data;
			toast.success(
				result.archived
					? "This hostel had booking history, so it was archived and hidden from listings."
					: "Hostel deleted successfully.",
			);
			setDeleteTarget(null);
			await refetch();
		} catch (err) {
			toast.error(
				getErrorMessage(
					err,
					"Could not delete this hostel. It may have active bookings.",
				),
			);
		} finally {
			setDeleting(false);
		}
	};

	return (
		<div>
			<PageHeader
				eyebrow="Manager"
				title="My hostels"
				description="Create and manage your hostel listings, add rooms and keep seat availability up to date."
				actions={
					<ButtonLink href="/dashboard/manager/hostels/new" variant="primary">
						<Plus className="h-4 w-4" />
						Add hostel
					</ButtonLink>
				}
			/>

			{loading && !data ? (
				<ListSkeleton rows={3} />
			) : error && !data ? (
				<ErrorState
					title="Could not load your hostels"
					message={error}
					onRetry={() => void refetch()}
				/>
			) : !data || data.length === 0 ? (
				<EmptyState
					icon={Building2}
					title="You have not listed any hostels yet"
					description="Create your first hostel, add rooms with their seats, and submit it for admin approval to start receiving applications."
					action={
						<ButtonLink href="/dashboard/manager/hostels/new" variant="primary">
							<Plus className="h-4 w-4" />
							Add your first hostel
						</ButtonLink>
					}
				/>
			) : (
				<div className="space-y-5">
					{data.map((hostel) => {
						const cover = hostel.images?.[0];
						return (
							<article
								key={hostel.id}
								className="overflow-hidden rounded-2xl border border-ink-200 bg-white shadow-card"
							>
								<div className="flex flex-col md:flex-row">
									<div className="relative h-44 w-full shrink-0 bg-ink-100 md:h-auto md:w-56">
										{cover ? (
											<img
												src={cover}
												alt={hostel.name}
												className="h-full w-full object-cover"
											/>
										) : (
											<div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-brand-100 to-brand-50">
												<Building2 className="h-10 w-10 text-brand-500" />
											</div>
										)}
									</div>

									<div className="flex min-w-0 flex-1 flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between">
										<div className="min-w-0">
											<div className="flex flex-wrap items-center gap-2">
												<ApprovalBadge status={hostel.approvalStatus} />
												{hostel.isFeatured ? (
													<Badge tone="amber">Featured</Badge>
												) : null}
												{!hostel.isActive ? (
													<Badge tone="gray">Deactivated</Badge>
												) : null}
											</div>
											<h2 className="mt-2 text-lg font-semibold tracking-tight text-ink-900">
												{hostel.name}
											</h2>
											<p className="mt-1 flex items-center gap-1.5 text-sm text-ink-500">
												<MapPin className="h-3.5 w-3.5 text-brand-600" />
												{hostel.area}, {hostel.city}
											</p>
											{hostel.approvalStatus === "PENDING" ? (
												<p className="mt-2 text-xs text-amber-700">
													Waiting for admin approval — this listing is not public yet.
												</p>
											) : hostel.approvalStatus === "REJECTED" ? (
												<p className="mt-2 text-xs text-rose-700">
													This listing was rejected by an admin. Update the details or
													contact an admin for another review.
												</p>
											) : !hostel.isActive ? (
												<p className="mt-2 text-xs text-ink-500">
													Deactivated by an admin — it is hidden from public search.
												</p>
											) : null}

											<div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-ink-600">
												<span className="inline-flex items-center gap-1.5">
													<DoorOpen className="h-3.5 w-3.5 text-ink-400" />
													{hostel.roomCount}{" "}
													{hostel.roomCount === 1 ? "room" : "rooms"}
												</span>
												<span className="inline-flex items-center gap-1.5">
													<BedDouble className="h-3.5 w-3.5 text-ink-400" />
													{hostel.totalSeats} seats
												</span>
												<span className="text-emerald-700">
													{hostel.availableSeats} available
												</span>
												<span className="text-sky-700">
													{hostel.reservedSeats} reserved
												</span>
												<span className="text-violet-700">
													{hostel.occupiedSeats} occupied
												</span>
												{hostel.maintenanceSeats > 0 ? (
													<span className="text-amber-700">
														{hostel.maintenanceSeats} maintenance
													</span>
												) : null}
												<span className="font-semibold text-ink-800">
													from {formatCurrency(hostel.startingPrice)}/mo
												</span>
											</div>
										</div>

										<div className="flex shrink-0 flex-wrap gap-2 lg:flex-col">
											<Link
												href={`/dashboard/manager/hostels/${hostel.id}/rooms`}
												className="inline-flex h-9 items-center justify-center gap-2 rounded-xl bg-brand-700 px-3.5 text-xs font-semibold text-white transition hover:bg-brand-800"
											>
												<DoorOpen className="h-3.5 w-3.5" />
												Manage rooms
											</Link>
											<div className="flex gap-2">
												<Link
													href={`/dashboard/manager/hostels/${hostel.id}/edit`}
													className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border border-ink-300 bg-white px-3 text-xs font-semibold text-ink-700 transition hover:bg-ink-50"
												>
													<Pencil className="h-3.5 w-3.5" />
													Edit
												</Link>
												<Button
													variant="outline"
													size="sm"
													className="flex-1 text-rose-700 hover:border-rose-200 hover:bg-rose-50"
													onClick={() => setDeleteTarget(hostel)}
												>
													<Trash2 className="h-3.5 w-3.5" />
													Delete
												</Button>
											</div>
										</div>
									</div>
								</div>
							</article>
						);
					})}
				</div>
			)}

			<ConfirmModal
				open={Boolean(deleteTarget)}
				onClose={() => setDeleteTarget(null)}
				onConfirm={handleDelete}
				title="Delete this hostel?"
				description={
					<>
						<p>
							You are about to delete{" "}
							<span className="font-semibold text-ink-800">
								{deleteTarget?.name}
							</span>
							.
						</p>
						<p className="mt-2">
							If this hostel has active bookings it cannot be deleted. Hostels
							with historical bookings are archived and hidden instead.
						</p>
					</>
				}
				confirmLabel="Delete hostel"
				loading={deleting}
			/>
		</div>
	);
}
