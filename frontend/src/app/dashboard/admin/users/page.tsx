"use client";

import {
	Ban,
	CheckCircle2,
	Search,
	ShieldCheck,
	Users,
	X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { RoleBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { PageHeader } from "@/components/ui/PageHeader";
import { Pagination } from "@/components/ui/Pagination";
import { Select } from "@/components/ui/Select";
import { ListSkeleton } from "@/components/ui/Skeleton";
import { useAuth } from "@/context/AuthContext";
import { useDebounce } from "@/hooks/useDebounce";
import { useFetch } from "@/hooks/useFetch";
import { api, getErrorMessage } from "@/lib/api";
import { getRoleLabel, ROLE_OPTIONS } from "@/lib/constants";
import { formatDate, getInitials } from "@/lib/format";
import type { ApiEnvelope, PaginationMeta, Role, User } from "@/types";

const PAGE_LIMIT = 10;

export default function AdminUsersPage() {
	const { user: currentUser } = useAuth();
	const [searchInput, setSearchInput] = useState("");
	const [role, setRole] = useState("");
	const [page, setPage] = useState(1);
	const debouncedSearch = useDebounce(searchInput, 400);

	const [roleTarget, setRoleTarget] = useState<{
		user: User;
		role: Role;
	} | null>(null);
	const [blockTarget, setBlockTarget] = useState<{
		user: User;
		nextBlocked: boolean;
	} | null>(null);
	const [saving, setSaving] = useState(false);

	useEffect(() => {
		setPage(1);
	}, [debouncedSearch, role]);

	const query = new URLSearchParams();
	query.set("page", String(page));
	query.set("limit", String(PAGE_LIMIT));
	if (debouncedSearch.trim()) query.set("search", debouncedSearch.trim());
	if (role) query.set("role", role);

	const { data, meta, loading, error, refetch } = useFetch<
		User[],
		PaginationMeta
	>(`/admin/users?${query.toString()}`);

	const handleRoleChange = async () => {
		if (!roleTarget) return;
		setSaving(true);
		try {
			await api.patch<ApiEnvelope<User>>(
				`/admin/users/${roleTarget.user.id}/role`,
				{ role: roleTarget.role },
			);
			toast.success(
				`${roleTarget.user.name} is now ${getRoleLabel(roleTarget.role)}.`,
			);
			setRoleTarget(null);
			await refetch();
		} catch (err) {
			toast.error(getErrorMessage(err, "Could not change this user's role."));
		} finally {
			setSaving(false);
		}
	};

	const handleBlockToggle = async () => {
		if (!blockTarget) return;
		setSaving(true);
		try {
			await api.patch<ApiEnvelope<User>>(
				`/admin/users/${blockTarget.user.id}/block`,
				{ isBlocked: blockTarget.nextBlocked },
			);
			toast.success(
				blockTarget.nextBlocked
					? `${blockTarget.user.name} has been blocked.`
					: `${blockTarget.user.name} has been unblocked.`,
			);
			setBlockTarget(null);
			await refetch();
		} catch (err) {
			toast.error(getErrorMessage(err, "Could not update this user."));
		} finally {
			setSaving(false);
		}
	};

	const isSelf = (user: User) => user.id === currentUser?.id;
	const hasFilters = Boolean(searchInput.trim() || role);

	return (
		<div>
			<PageHeader
				eyebrow="Admin"
				title="User management"
				description="Search all users, change their roles, and block or unblock accounts. You cannot block or demote your own account."
			/>

			<div className="mb-5 flex flex-col gap-3 rounded-2xl border border-ink-200 bg-white p-4 shadow-card sm:flex-row sm:items-end">
				<div className="relative flex-1">
					<Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
					<input
						type="search"
						value={searchInput}
						onChange={(event) => setSearchInput(event.target.value)}
						placeholder="Search by name or email…"
						aria-label="Search users"
						className="h-10 w-full rounded-xl border border-ink-300 bg-white pl-10 pr-4 text-sm text-ink-900 shadow-sm outline-none transition placeholder:text-ink-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/25"
					/>
				</div>
				<Select
					aria-label="Filter by role"
					value={role}
					onChange={(event) => setRole(event.target.value)}
					containerClassName="w-full sm:w-48"
				>
					<option value="">All roles</option>
					{ROLE_OPTIONS.map((item: Role) => (
						<option key={item} value={item}>
							{getRoleLabel(item)}
						</option>
					))}
				</Select>
				{hasFilters ? (
					<Button
						variant="ghost"
						size="sm"
						className="h-10"
						onClick={() => {
							setSearchInput("");
							setRole("");
						}}
					>
						<X className="h-3.5 w-3.5" />
						Clear
					</Button>
				) : null}
			</div>

			<div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm text-ink-500">
				<p>
					{meta ? (
						<>
							<span className="font-semibold text-ink-800">{meta.total}</span>{" "}
							{meta.total === 1 ? "user" : "users"} found
						</>
					) : loading ? (
						"Loading users…"
					) : (
						""
					)}
				</p>
			</div>

			{loading && !data ? (
				<ListSkeleton rows={4} />
			) : error && !data ? (
				<ErrorState
					title="Could not load users"
					message={error}
					onRetry={() => void refetch()}
				/>
			) : !data || data.length === 0 ? (
				<EmptyState
					icon={Users}
					title="No users found"
					description="No users match your search and role filter. Try clearing the filters."
					action={
						hasFilters ? (
							<Button
								variant="outline"
								size="sm"
								onClick={() => {
									setSearchInput("");
									setRole("");
								}}
							>
								Clear filters
							</Button>
						) : null
					}
				/>
			) : (
				<>
					<div className="overflow-hidden rounded-2xl border border-ink-200 bg-white shadow-card">
						<div className="overflow-x-auto">
							<table className="w-full min-w-[820px] text-left text-sm">
								<thead className="bg-ink-50 text-[11px] uppercase tracking-wide text-ink-500">
									<tr>
										<th className="px-4 py-3 font-semibold">User</th>
										<th className="px-4 py-3 font-semibold">Role</th>
										<th className="px-4 py-3 font-semibold">Status</th>
										<th className="px-4 py-3 font-semibold">Joined</th>
										<th className="px-4 py-3 text-right font-semibold">Actions</th>
									</tr>
								</thead>
								<tbody className="divide-y divide-ink-100">
									{data.map((user) => {
										const self = isSelf(user);
										return (
											<tr
												key={user.id}
												className="align-middle hover:bg-ink-50/50"
											>
												<td className="px-4 py-3.5">
													<div className="flex items-center gap-3">
														<span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-100 text-xs font-bold text-brand-800">
															{user.avatar ? (
																<img
																	src={user.avatar}
																	alt={user.name}
																	className="h-full w-full object-cover"
																/>
															) : (
																getInitials(user.name)
															)}
														</span>
														<div className="min-w-0">
															<p className="flex items-center gap-1.5 text-sm font-semibold text-ink-900">
																<span className="truncate">{user.name}</span>
																{self ? (
																	<span className="rounded bg-ink-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-ink-500">
																		You
																	</span>
																) : null}
															</p>
															<p className="truncate text-xs text-ink-500">
																{user.email}
															</p>
															<p className="text-[11px] text-ink-400">
																{user.provider === "GOOGLE" ? "Google sign-in" : "Email sign-in"}
															</p>
														</div>
													</div>
												</td>
												<td className="px-4 py-3.5">
													<RoleBadge role={user.role} />
												</td>
												<td className="px-4 py-3.5">
													{user.isBlocked ? (
														<span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-rose-700 ring-1 ring-inset ring-rose-200">
															<Ban className="h-3 w-3" />
															Blocked
														</span>
													) : (
														<span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-emerald-800 ring-1 ring-inset ring-emerald-200">
															<CheckCircle2 className="h-3 w-3" />
															Active
														</span>
													)}
												</td>
												<td className="whitespace-nowrap px-4 py-3.5 text-xs text-ink-500">
													{formatDate(user.createdAt)}
												</td>
												<td className="px-4 py-3.5">
													<div className="flex flex-col items-end gap-2">
														<div className="flex items-center gap-2">
															<Select
																aria-label={`Role for ${user.name}`}
																value={user.role}
																disabled={self}
																title={
																	self
																		? "You cannot change your own role"
																		: `Change role for ${user.name}`
																}
																onChange={(event) => {
																	const nextRole = event.target.value as Role;
																	if (nextRole === user.role) return;
																	setRoleTarget({ user, role: nextRole });
																}}
																className="!h-9 !w-40 !text-xs"
															>
																{ROLE_OPTIONS.map((item: Role) => (
																	<option key={item} value={item}>
																		{getRoleLabel(item)}
																	</option>
																))}
															</Select>
														</div>
														<Button
															variant="outline"
															size="sm"
															disabled={self}
															title={
																self
																	? "You cannot block your own account"
																	: user.isBlocked
																		? "Unblock this user"
																		: "Block this user"
															}
															className={
																user.isBlocked
																	? "text-emerald-700 hover:border-emerald-200 hover:bg-emerald-50"
																	: "text-rose-700 hover:border-rose-200 hover:bg-rose-50"
															}
															onClick={() =>
																setBlockTarget({
																	user,
																	nextBlocked: !user.isBlocked,
																})
															}
														>
															{user.isBlocked ? (
																<>
																	<ShieldCheck className="h-3.5 w-3.5" />
																	Unblock
																</>
															) : (
																<>
																	<Ban className="h-3.5 w-3.5" />
																	Block
																</>
															)}
														</Button>
													</div>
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

			<ConfirmModal
				open={Boolean(roleTarget)}
				onClose={() => setRoleTarget(null)}
				onConfirm={handleRoleChange}
				tone={
					roleTarget?.role === "ADMIN"
						? "danger"
						: roleTarget?.role === "MANAGER"
							? "primary"
							: "primary"
				}
				title={`Change role to ${roleTarget ? getRoleLabel(roleTarget.role) : ""}?`}
				description={
					roleTarget ? (
						<>
							<p>
								<span className="font-semibold text-ink-800">
									{roleTarget.user.name}
								</span>{" "}
								({roleTarget.user.email}) is currently{" "}
								<span className="font-semibold text-ink-800">
									{getRoleLabel(roleTarget.user.role)}
								</span>
								.
							</p>
							<p className="mt-2">
								You are about to change their role to{" "}
								<span className="font-semibold text-ink-800">
									{getRoleLabel(roleTarget.role)}
								</span>
								.
								{roleTarget.role === "ADMIN"
									? " Admins have full access to users, hostels, bookings and payments."
									: roleTarget.role === "MANAGER"
										? " Managers can create hostels, manage rooms and review applications."
										: " Students can apply for seats and pay for approved bookings."}
							</p>
						</>
					) : null
				}
				confirmLabel="Change role"
				loading={saving}
			/>

			<ConfirmModal
				open={Boolean(blockTarget)}
				onClose={() => setBlockTarget(null)}
				onConfirm={handleBlockToggle}
				tone={blockTarget?.nextBlocked ? "danger" : "success"}
				title={
					blockTarget?.nextBlocked ? "Block this user?" : "Unblock this user?"
				}
				description={
					blockTarget ? (
						blockTarget.nextBlocked ? (
							<>
								<p>
									<span className="font-semibold text-ink-800">
										{blockTarget.user.name}
									</span>{" "}
									will be signed out and unable to log in or use the platform
									until they are unblocked.
								</p>
								<p className="mt-2">
									Their existing bookings and listings are kept.
								</p>
							</>
						) : (
							<p>
								<span className="font-semibold text-ink-800">
									{blockTarget.user.name}
								</span>{" "}
								will be able to log in and use SeatLagbe again. If they were
								signed out when blocked, they will need to log in again.
							</p>
						)
					) : null
				}
				confirmLabel={blockTarget?.nextBlocked ? "Block user" : "Unblock user"}
				loading={saving}
			/>
		</div>
	);
}
