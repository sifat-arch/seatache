"use client";

import {
	Ban,
	CheckCircle2,
	ExternalLink,
	Eye,
	MapPin,
	Search,
	ShieldCheck,
	Star,
	Trash2,
	X,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ApprovalBadge, Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Pagination } from "@/components/ui/Pagination";
import { Select } from "@/components/ui/Select";
import { ListSkeleton } from "@/components/ui/Skeleton";
import { useDebounce } from "@/hooks/useDebounce";
import { useFetch } from "@/hooks/useFetch";
import { api, getErrorMessage } from "@/lib/api";
import {
	APPROVAL_STATUS_LABELS,
	APPROVAL_OPTIONS,
} from "@/lib/constants";
import { formatCurrency, formatDate, getInitials } from "@/lib/format";
import type {
	ApiEnvelope,
	ApprovalStatus,
	HostelAdmin,
	PaginationMeta,
} from "@/types";

const PAGE_LIMIT = 8;

type ConfirmAction = "approve" | "reject" | "deactivate" | "delete";
type DirectAction = "feature" | "unfeature" | "activate";

export function AdminHostelsClient() {
	const searchParams = useSearchParams();
	const initialApproval = searchParams.get("approvalStatus") ?? "";

	const [searchInput, setSearchInput] = useState("");
	const [approval, setApproval] = useState<string>(
		APPROVAL_OPTIONS.includes(initialApproval as ApprovalStatus)
			? initialApproval
			: "",
	);
	const [active, setActive] = useState("");
	const [page, setPage] = useState(1);
	const debouncedSearch = useDebounce(searchInput, 400);

	const [confirmTarget, setConfirmTarget] = useState<{
		hostel: HostelAdmin;
		action: ConfirmAction;
	} | null>(null);
	const [busy, setBusy] = useState<{
		id: string;
		action: ConfirmAction | DirectAction;
	} | null>(null);

	useEffect(() => {
		setPage(1);
	}, [debouncedSearch, approval, active]);

	const query = new URLSearchParams();
	query.set("page", String(page));
	query.set("limit", String(PAGE_LIMIT));
	if (debouncedSearch.trim()) query.set("search", debouncedSearch.trim());
	if (approval) query.set("approvalStatus", approval);
	if (active) query.set("isActive", active);

	const { data, meta, loading, error, refetch } = useFetch<
		HostelAdmin[],
		PaginationMeta
	>(`/admin/hostels?${query.toString()}`);

	const hasFilters = Boolean(
		searchInput.trim() || approval || active,
	);

	const clearFilters = () => {
		setSearchInput("");
		setApproval("");
		setActive("");
	};

	const runDirectAction = async (
		hostel: HostelAdmin,
		action: DirectAction,
	) => {
		setBusy({ id: hostel.id, action });
		try {
			if (action === "feature" || action === "unfeature") {
				await api.patch<ApiEnvelope<HostelAdmin>>(
					`/admin/hostels/${hostel.id}/approve`,
					{ isFeatured: action === "feature" },
				);
				toast.success(
					action === "feature"
						? `${hostel.name} is now featured on the home page.`
						: `${hostel.name} is no longer featured.`,
				);
			} else {
				await api.patch<ApiEnvelope<HostelAdmin>>(
					`/admin/hostels/${hostel.id}/approve`,
					{ isActive: true },
				);
				toast.success(`${hostel.name} has been activated.`);
			}
			await refetch();
		} catch (err) {
			toast.error(getErrorMessage(err, "Could not update this hostel."));
		} finally {
			setBusy(null);
		}
	};

	const runConfirmAction = async () => {
		if (!confirmTarget) return;
		const { hostel, action } = confirmTarget;
		setBusy({ id: hostel.id, action });
		try {
			if (action === "delete") {
				const response = await api.delete<
					ApiEnvelope<{ deleted: boolean; archived: boolean }>
				>(`/hostels/${hostel.id}`);
				toast.success(
					response.data.data.archived
						? `${hostel.name} has booking history, so it was archived and hidden.`
						: `${hostel.name} was deleted.`,
				);
			} else if (action === "approve") {
				await api.patch<ApiEnvelope<HostelAdmin>>(
					`/admin/hostels/${hostel.id}/approve`,
					{ approvalStatus: "APPROVED" },
				);
				toast.success(
					`${hostel.name} approved. It is now visible to students if active and has rooms.`,
				);
			} else if (action === "reject") {
				await api.patch<ApiEnvelope<HostelAdmin>>(
					`/admin/hostels/${hostel.id}/approve`,
					{ approvalStatus: "REJECTED" },
				);
				toast.success(`${hostel.name} was rejected and hidden from students.`);
			} else {
				await api.patch<ApiEnvelope<HostelAdmin>>(
					`/admin/hostels/${hostel.id}/approve`,
					{ isActive: false },
				);
				toast.success(`${hostel.name} was deactivated and hidden from search.`);
			}
			setConfirmTarget(null);
			await refetch();
		} catch (err) {
			toast.error(getErrorMessage(err, "Could not complete this action."));
		} finally {
			setBusy(null);
		}
	};

	const confirmCopy: Record<
		ConfirmAction,
		{ title: string; description: (hostel: HostelAdmin) => React.ReactNode; label: string; tone: "danger" | "success" | "primary" }
	> = {
		approve: {
			title: "Approve this hostel?",
			label: "Approve hostel",
			tone: "success",
			description: (hostel) => (
				<p>
					<span className="font-semibold text-ink-800">{hostel.name}</span> by{" "}
					{hostel.manager?.name ?? "the manager"} will be marked as{" "}
					<strong>Approved</strong>. It becomes publicly visible only while it is
					active and has at least one active room.
				</p>
			),
		},
		reject: {
			title: "Reject this hostel?",
			label: "Reject hostel",
			tone: "danger",
			description: (hostel) => (
				<p>
					<span className="font-semibold text-ink-800">{hostel.name}</span> will
					be marked as <strong>Rejected</strong> and hidden from public search.
					The manager will see the rejected badge and can edit the listing for a
					future review.
				</p>
			),
		},
		deactivate: {
			title: "Deactivate this hostel?",
			label: "Deactivate hostel",
			tone: "danger",
			description: (hostel) => (
				<>
					<p>
						<span className="font-semibold text-ink-800">{hostel.name}</span> will
						be hidden from public listings and students will not be able to apply
						for its seats.
					</p>
					<p className="mt-2">
						Existing bookings and payment history are not affected. You can
						reactivate it at any time.
					</p>
				</>
			),
		},
		delete: {
			title: "Delete this hostel?",
			label: "Delete hostel",
			tone: "danger",
			description: (hostel) => (
				<>
					<p>
						You are about to permanently delete{" "}
						<span className="font-semibold text-ink-800">{hostel.name}</span>.
					</p>
					<p className="mt-2">
						Hostels with active bookings cannot be deleted. Hostels with booking
						history are archived and hidden from all lists instead.
					</p>
				</>
			),
		},
	};

	const confirmLoading =
		busy !== null &&
		confirmTarget !== null &&
		busy.id === confirmTarget.hostel.id &&
		busy.action === confirmTarget.action;

	return (
		<div>
			<div className="mb-5 flex flex-col gap-3 rounded-2xl border border-ink-200 bg-white p-4 shadow-card lg:flex-row lg:items-end">
				<div className="relative flex-1">
					<Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
					<input
						type="search"
						value={searchInput}
						onChange={(event) => setSearchInput(event.target.value)}
						placeholder="Search by hostel name, area or city…"
						aria-label="Search hostels"
						className="h-10 w-full rounded-xl border border-ink-300 bg-white pl-10 pr-4 text-sm text-ink-900 shadow-sm outline-none transition placeholder:text-ink-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/25"
					/>
				</div>
				<div className="grid grid-cols-2 gap-3 lg:w-[380px]">
					<Select
						aria-label="Filter by approval status"
						value={approval}
						onChange={(event) => setApproval(event.target.value)}
					>
						<option value="">All approvals</option>
						{APPROVAL_OPTIONS.map((item: ApprovalStatus) => (
							<option key={item} value={item}>
								{APPROVAL_STATUS_LABELS[item]}
							</option>
						))}
					</Select>
					<Select
						aria-label="Filter by active state"
						value={active}
						onChange={(event) => setActive(event.target.value)}
					>
						<option value="">All states</option>
						<option value="true">Active only</option>
						<option value="false">Deactivated only</option>
					</Select>
				</div>
				{hasFilters ? (
					<Button
						variant="ghost"
						size="sm"
						className="h-10"
						onClick={clearFilters}
					>
						<X className="h-3.5 w-3.5" />
						Clear
					</Button>
				) : null}
			</div>

			<p className="mb-3 text-sm text-ink-500">
				{meta ? (
					<>
						<span className="font-semibold text-ink-800">{meta.total}</span>{" "}
						{meta.total === 1 ? "hostel" : "hostels"} found
					</>
				) : loading ? (
					"Loading hostels…"
				) : (
					""
				)}
			</p>

			{loading && !data ? (
				<ListSkeleton rows={4} />
			) : error && !data ? (
				<ErrorState
					title="Could not load hostels"
					message={error}
					onRetry={() => void refetch()}
				/>
			) : !data || data.length === 0 ? (
				<EmptyState
					icon={Eye}
					title="No hostels found"
					description="No hostels match your current search and filters. Try clearing the filters."
					action={
						hasFilters ? (
							<Button variant="outline" size="sm" onClick={clearFilters}>
								Clear filters
							</Button>
						) : null
					}
				/>
			) : (
				<>
					<div className="space-y-5">
						{data.map((hostel) => {
							const cover = hostel.images?.[0];
							const isBusy = busy?.id === hostel.id;
							const publiclyVisible =
								hostel.approvalStatus === "APPROVED" &&
								hostel.isActive &&
								hostel.roomCount > 0;
							return (
								<article
									key={hostel.id}
									className={`overflow-hidden rounded-2xl border bg-white shadow-card ${
										hostel.approvalStatus === "PENDING"
											? "border-amber-300 ring-1 ring-amber-200"
											: "border-ink-200"
									}`}
								>
									<div className="flex flex-col lg:flex-row">
										<div className="relative h-44 w-full shrink-0 bg-ink-100 lg:h-auto lg:w-52">
											{cover ? (
												<img
													src={cover}
													alt={hostel.name}
													className="h-full w-full object-cover"
												/>
											) : (
												<div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-brand-100 to-brand-50 text-sm font-semibold text-brand-600">
													No image
												</div>
											)}
										</div>

										<div className="min-w-0 flex-1 p-5">
											<div className="flex flex-wrap items-center gap-2">
												<ApprovalBadge status={hostel.approvalStatus} />
												{hostel.isFeatured ? (
													<Badge tone="amber">Featured</Badge>
												) : null}
												{!hostel.isActive ? (
													<Badge tone="gray">Deactivated</Badge>
												) : (
													<Badge tone="green">Active</Badge>
												)}
												<span className="text-xs text-ink-400">
													Created {formatDate(hostel.createdAt)}
												</span>
											</div>

											<div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
												<h2 className="text-lg font-semibold tracking-tight text-ink-900">
													{hostel.name}
												</h2>
												<span className="inline-flex items-center gap-1 text-xs text-ink-500">
													<MapPin className="h-3.5 w-3.5 text-brand-600" />
													{hostel.area}, {hostel.city}
												</span>
											</div>

											<p className="mt-2 line-clamp-2 text-sm leading-relaxed text-ink-500">
												{hostel.description}
											</p>

											<div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-ink-600">
												<span className="font-semibold text-ink-800">
													from {formatCurrency(hostel.startingPrice)}/mo
												</span>
												<span>Admission {formatCurrency(hostel.admissionFee)}</span>
												<span>
													{hostel.roomCount}{" "}
													{hostel.roomCount === 1 ? "room" : "rooms"} ·{" "}
													{hostel.totalSeats} seats
												</span>
												<span className="text-emerald-700">
													{hostel.availableSeats} available
												</span>
												<span className="text-violet-700">
													{hostel.occupiedSeats} occupied
												</span>
												{hostel.maintenanceSeats > 0 ? (
													<span className="text-amber-700">
														{hostel.maintenanceSeats} maintenance
													</span>
												) : null}
												{hostel.reviewCount > 0 ? (
													<span className="inline-flex items-center gap-1">
														<Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
														{Number(hostel.averageRating).toFixed(1)} (
														{hostel.reviewCount})
													</span>
												) : null}
											</div>

											{hostel.approvalStatus === "PENDING" ? (
												<p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 ring-1 ring-inset ring-amber-200">
													Pending review — check the details and approve or reject
													this listing.
												</p>
											) : null}

											<div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-ink-100 pt-3 text-xs text-ink-500">
												<span className="inline-flex items-center gap-2">
													<span className="flex h-7 w-7 items-center justify-center overflow-hidden rounded-full bg-brand-100 text-[10px] font-bold text-brand-800">
														{hostel.manager?.avatar ? (
															<img
																src={hostel.manager.avatar}
																alt={hostel.manager.name}
																className="h-full w-full object-cover"
															/>
														) : (
															getInitials(hostel.manager?.name)
														)}
													</span>
													Manager:{" "}
													<span className="font-medium text-ink-700">
														{hostel.manager?.name ?? "—"}
													</span>
													{hostel.manager?.phone ? (
														<span className="text-ink-400">
															· {hostel.manager.phone}
														</span>
													) : null}
												</span>
												{publiclyVisible ? (
													<Link
														href={`/hostels/${hostel.id}`}
														target="_blank"
														className="inline-flex items-center gap-1 font-semibold text-brand-700 hover:text-brand-800"
													>
														View public page
														<ExternalLink className="h-3 w-3" />
													</Link>
												) : (
													<span className="text-ink-400">
														Not publicly visible
													</span>
												)}
											</div>
										</div>

										<div className="flex flex-wrap content-start gap-2 border-t border-ink-100 bg-ink-50/50 p-4 lg:w-48 lg:flex-col lg:border-l lg:border-t-0">
											{hostel.approvalStatus !== "APPROVED" ? (
												<Button
													variant="success"
													size="sm"
													disabled={isBusy}
													onClick={() =>
														setConfirmTarget({ hostel, action: "approve" })
													}
													className="lg:w-full"
												>
													<CheckCircle2 className="h-3.5 w-3.5" />
													Approve
												</Button>
											) : null}
											{hostel.approvalStatus !== "REJECTED" ? (
												<Button
													variant="outline"
													size="sm"
													disabled={isBusy}
													onClick={() =>
														setConfirmTarget({ hostel, action: "reject" })
													}
													className="text-rose-700 hover:border-rose-200 hover:bg-rose-50 lg:w-full"
												>
													<X className="h-3.5 w-3.5" />
													Reject
												</Button>
											) : null}
											{hostel.approvalStatus === "APPROVED" ? (
												<Button
													variant="outline"
													size="sm"
													loading={busy?.id === hostel.id && busy.action === (hostel.isFeatured ? "unfeature" : "feature")}
													disabled={isBusy}
													onClick={() =>
														void runDirectAction(
															hostel,
															hostel.isFeatured ? "unfeature" : "feature",
														)
													}
													className="lg:w-full"
												>
													<Star className="h-3.5 w-3.5" />
													{hostel.isFeatured ? "Unfeature" : "Feature"}
												</Button>
											) : null}
											{hostel.isActive ? (
												<Button
													variant="outline"
													size="sm"
													disabled={isBusy}
													onClick={() =>
														setConfirmTarget({ hostel, action: "deactivate" })
													}
													className="lg:w-full"
												>
													<Ban className="h-3.5 w-3.5" />
													Deactivate
												</Button>
											) : (
												<Button
													variant="secondary"
													size="sm"
													loading={busy?.id === hostel.id && busy.action === "activate"}
													disabled={isBusy}
													onClick={() => void runDirectAction(hostel, "activate")}
													className="lg:w-full"
												>
													<ShieldCheck className="h-3.5 w-3.5" />
													Activate
												</Button>
											)}
											<Button
												variant="outline"
												size="sm"
												disabled={isBusy}
												onClick={() =>
													setConfirmTarget({ hostel, action: "delete" })
												}
												className="text-rose-700 hover:border-rose-200 hover:bg-rose-50 lg:w-full"
											>
												<Trash2 className="h-3.5 w-3.5" />
												Delete
											</Button>
										</div>
									</div>
								</article>
							);
						})}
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
				open={Boolean(confirmTarget)}
				onClose={() => {
					if (!confirmLoading) setConfirmTarget(null);
				}}
				onConfirm={runConfirmAction}
				title={
					confirmTarget ? confirmCopy[confirmTarget.action].title : "Confirm"
				}
				description={
					confirmTarget
						? confirmCopy[confirmTarget.action].description(confirmTarget.hostel)
						: ""
				}
				confirmLabel={
					confirmTarget ? confirmCopy[confirmTarget.action].label : "Confirm"
				}
				tone={confirmTarget ? confirmCopy[confirmTarget.action].tone : "danger"}
				loading={confirmLoading}
			/>
		</div>
	);
}
