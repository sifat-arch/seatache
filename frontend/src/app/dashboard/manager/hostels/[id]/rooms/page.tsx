"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
	ArrowLeft,
	Bath,
	Building2,
	Layers,
	Pencil,
	Plus,
	Power,
	Trash2,
	Wind,
	Wrench,
} from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { SeatBadge, SeatLegend } from "@/components/hostel/SeatBadge";
import { RoomFormModal } from "@/components/manager/RoomFormModal";
import { ApprovalBadge, Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { PageHeader } from "@/components/ui/PageHeader";
import { ListSkeleton } from "@/components/ui/Skeleton";
import { useFetch } from "@/hooks/useFetch";
import { api, getErrorMessage } from "@/lib/api";
import { getRoomTypeLabel } from "@/lib/constants";
import { formatCurrency } from "@/lib/format";
import { seatRenameSchema, type SeatRenameFormValues } from "@/lib/validations";
import type {
	ApiEnvelope,
	HostelManaged,
	RoomWithSeats,
	Seat,
} from "@/types";

export default function ManagerRoomsPage() {
	const params = useParams<{ id: string }>();
	const hostelId = params?.id;
	const { data, loading, error, refetch } = useFetch<HostelManaged[]>(
		"/hostels/my",
	);
	const hostel = data?.find((item) => item.id === hostelId) ?? null;

	const [roomModalOpen, setRoomModalOpen] = useState(false);
	const [editingRoom, setEditingRoom] = useState<RoomWithSeats | null>(null);
	const [deleteRoom, setDeleteRoom] = useState<RoomWithSeats | null>(null);
	const [deletingRoom, setDeletingRoom] = useState(false);
	const [renameSeat, setRenameSeat] = useState<Seat | null>(null);
	const [busySeatId, setBusySeatId] = useState<string | null>(null);

	const {
		register: registerRename,
		handleSubmit: handleRenameSubmit,
		reset: resetRename,
		formState: {
			errors: renameErrors,
			isSubmitting: renaming,
		},
	} = useForm<SeatRenameFormValues>({
		resolver: zodResolver(seatRenameSchema),
		defaultValues: { label: "" },
	});

	useEffect(() => {
		if (renameSeat) {
			resetRename({ label: renameSeat.label });
		}
	}, [renameSeat, resetRename]);

	const openAddRoom = () => {
		setEditingRoom(null);
		setRoomModalOpen(true);
	};

	const openEditRoom = (room: RoomWithSeats) => {
		setEditingRoom(room);
		setRoomModalOpen(true);
	};

	const handleDeleteRoom = async () => {
		if (!deleteRoom) return;
		setDeletingRoom(true);
		try {
			const response = await api.delete<
				ApiEnvelope<{ deleted: boolean; archived: boolean }>
			>(`/rooms/${deleteRoom.id}`);
			toast.success(
				response.data.data.archived
					? "Room had booking history, so it was archived and hidden."
					: `Room ${deleteRoom.roomNumber} deleted.`,
			);
			setDeleteRoom(null);
			await refetch();
		} catch (err) {
			toast.error(
				getErrorMessage(
					err,
					"Could not delete this room. It may have active bookings.",
				),
			);
		} finally {
			setDeletingRoom(false);
		}
	};

	const handleToggleMaintenance = async (seat: Seat) => {
		if (seat.status !== "AVAILABLE" && seat.status !== "MAINTENANCE") {
			toast.error(
				"Only available or maintenance seats can be toggled. This seat has an active booking.",
			);
			return;
		}
		const nextStatus =
			seat.status === "AVAILABLE" ? "MAINTENANCE" : "AVAILABLE";
		setBusySeatId(seat.id);
		try {
			await api.patch<ApiEnvelope<Seat>>(`/seats/${seat.id}`, {
				status: nextStatus,
			});
			toast.success(
				nextStatus === "MAINTENANCE"
					? `Seat ${seat.label} is now under maintenance.`
					: `Seat ${seat.label} is now available.`,
			);
			await refetch();
		} catch (err) {
			toast.error(getErrorMessage(err, "Could not update this seat."));
		} finally {
			setBusySeatId(null);
		}
	};

	const onRenameSubmit = async (values: SeatRenameFormValues) => {
		if (!renameSeat) return;
		try {
			await api.patch<ApiEnvelope<Seat>>(`/seats/${renameSeat.id}`, {
				label: values.label.trim(),
			});
			toast.success(`Seat renamed to ${values.label.trim()}.`);
			setRenameSeat(null);
			await refetch();
		} catch (err) {
			toast.error(getErrorMessage(err, "Could not rename this seat."));
		}
	};

	if (loading && !data) {
		return (
			<div className="space-y-5">
				<ListSkeleton rows={3} />
			</div>
		);
	}

	if (error && !data) {
		return (
			<ErrorState
				title="Could not load this hostel"
				message={error}
				onRetry={() => void refetch()}
			/>
		);
	}

	if (!hostel) {
		return (
			<div>
				<Link
					href="/dashboard/manager/hostels"
					className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-ink-500 hover:text-brand-700"
				>
					<ArrowLeft className="h-4 w-4" />
					Back to my hostels
				</Link>
				<ErrorState
					title="Hostel not found"
					message="We could not find this hostel among your listings. It may have been deleted or belongs to someone else."
					action={
						<ButtonLink href="/dashboard/manager/hostels" size="sm">
							Back to my hostels
						</ButtonLink>
					}
				/>
			</div>
		);
	}

	return (
		<div>
			<Link
				href="/dashboard/manager/hostels"
				className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-ink-500 hover:text-brand-700"
			>
				<ArrowLeft className="h-4 w-4" />
				Back to my hostels
			</Link>

			<PageHeader
				eyebrow="Rooms & seats"
				title={hostel.name}
				description={`${hostel.area}, ${hostel.city} · ${hostel.roomCount} ${hostel.roomCount === 1 ? "room" : "rooms"} · ${hostel.totalSeats} seats · from ${formatCurrency(hostel.startingPrice)}/month`}
				actions={
					<Button variant="primary" onClick={openAddRoom}>
						<Plus className="h-4 w-4" />
						Add room
					</Button>
				}
			/>

			<div className="mb-5 flex flex-wrap items-center gap-2">
				<ApprovalBadge status={hostel.approvalStatus} />
				{hostel.isFeatured ? <Badge tone="amber">Featured</Badge> : null}
				{!hostel.isActive ? <Badge tone="gray">Deactivated</Badge> : null}
				<span className="text-xs text-ink-500">
					{hostel.availableSeats} available · {hostel.reservedSeats} reserved ·{" "}
					{hostel.occupiedSeats} occupied · {hostel.maintenanceSeats}{" "}
					maintenance
				</span>
			</div>

			{hostel.approvalStatus !== "APPROVED" || !hostel.isActive ? (
				<div className="mb-5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3.5 text-sm text-amber-900">
					{hostel.approvalStatus === "PENDING"
						? "This hostel is still pending admin approval. You can prepare rooms now — it will become visible publicly once approved and active."
						: hostel.approvalStatus === "REJECTED"
							? "This hostel was rejected by an admin. Update the listing details or contact an admin before it can receive applications."
							: "This hostel is deactivated, so students cannot see or apply to it right now."}
				</div>
			) : null}

			<div className="mb-4 flex flex-wrap items-center justify-between gap-2">
				<h2 className="text-lg font-bold tracking-tight text-ink-900">
					Rooms
				</h2>
				<SeatLegend />
			</div>

			{hostel.rooms.length === 0 ? (
				<EmptyState
					icon={Building2}
					title="No rooms added yet"
					description="Add your first room with its capacity and monthly rent. Individual seats are created automatically for every room."
					action={
						<Button variant="primary" onClick={openAddRoom}>
							<Plus className="h-4 w-4" />
							Add your first room
						</Button>
					}
				/>
			) : (
				<div className="space-y-5">
					{hostel.rooms.map((room) => {
						const visibleSeats = room.seats;
						return (
							<article
								key={room.id}
								className="rounded-2xl border border-ink-200 bg-white p-5 shadow-card"
							>
								<div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
									<div>
										<div className="flex flex-wrap items-center gap-2">
											<h3 className="text-base font-semibold text-ink-900">
												Room {room.roomNumber}
											</h3>
											<span className="rounded-md bg-brand-50 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-brand-800">
												{getRoomTypeLabel(room.type)}
											</span>
											<span className="inline-flex items-center gap-1 text-xs text-ink-500">
												<Layers className="h-3.5 w-3.5" />
												Floor {room.floor}
											</span>
											{!room.isActive ? (
												<Badge tone="gray">Inactive</Badge>
											) : null}
										</div>
										<div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-ink-500">
											<span>
												{room.capacity}{" "}
												{room.capacity === 1 ? "seat" : "seats"} capacity
											</span>
											{room.attachedBath ? (
												<span className="inline-flex items-center gap-1">
													<Bath className="h-3.5 w-3.5" />
													Attached bath
												</span>
											) : null}
											{room.balcony ? (
												<span className="inline-flex items-center gap-1">
													<Wind className="h-3.5 w-3.5" />
													Balcony
												</span>
											) : null}
											<span className="font-semibold text-ink-800">
												{formatCurrency(room.monthlyRent)}
												<span className="font-normal text-ink-500">
													{" "}
													/seat/month
												</span>
											</span>
										</div>
										{room.description ? (
											<p className="mt-2 text-sm leading-relaxed text-ink-500">
												{room.description}
											</p>
										) : null}
									</div>
									<div className="flex shrink-0 flex-wrap gap-2">
										<Button
											variant="outline"
											size="sm"
											onClick={() => openEditRoom(room)}
										>
											<Pencil className="h-3.5 w-3.5" />
											Edit room
										</Button>
										<Button
											variant="outline"
											size="sm"
											className="text-rose-700 hover:border-rose-200 hover:bg-rose-50"
											onClick={() => setDeleteRoom(room)}
										>
											<Trash2 className="h-3.5 w-3.5" />
											Delete
										</Button>
									</div>
								</div>

								<div className="mt-4 border-t border-ink-100 pt-4">
									<p className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-ink-500">
										Seats ({room.seats.length})
									</p>
									{room.seats.length === 0 ? (
										<p className="text-sm text-ink-500">
											No seats have been generated for this room.
										</p>
									) : (
										<div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
											{visibleSeats.map((seat) => {
												const canToggle =
													seat.status === "AVAILABLE" ||
													seat.status === "MAINTENANCE";
												const busy = busySeatId === seat.id;
												return (
													<div
														key={seat.id}
														className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-ink-200 bg-ink-50/50 px-3 py-2.5"
													>
														<div className="flex items-center gap-2">
															<span className="text-sm font-bold text-ink-900">
																{seat.label}
															</span>
															<SeatBadge status={seat.status} />
														</div>
														<div className="flex items-center gap-1">
															<button
																type="button"
																onClick={() => setRenameSeat(seat)}
																className="rounded-lg p-1.5 text-ink-500 transition hover:bg-white hover:text-brand-700"
																title={`Rename seat ${seat.label}`}
																aria-label={`Rename seat ${seat.label}`}
															>
																<Pencil className="h-3.5 w-3.5" />
															</button>
															<button
																type="button"
																disabled={!canToggle || busy}
																onClick={() => void handleToggleMaintenance(seat)}
																className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-semibold text-ink-600 transition hover:bg-white hover:text-ink-900 disabled:cursor-not-allowed disabled:opacity-40"
																title={
																	canToggle
																		? seat.status === "AVAILABLE"
																			? "Set under maintenance"
																			: "Make available"
																		: "Seat has an active booking and cannot be changed"
																}
															>
																{seat.status === "AVAILABLE" ? (
																	<>
																		<Wrench className="h-3.5 w-3.5" />
																		Maintenance
																	</>
																) : seat.status === "MAINTENANCE" ? (
																	<>
																		<Power className="h-3.5 w-3.5" />
																		Make available
																	</>
																) : (
																	<>
																		<Power className="h-3.5 w-3.5" />
																		Locked
																	</>
																)}
															</button>
														</div>
													</div>
												);
											})}
										</div>
									)}
								</div>
							</article>
						);
					})}
				</div>
			)}

			<RoomFormModal
				open={roomModalOpen}
				onClose={() => setRoomModalOpen(false)}
				hostelId={hostel.id}
				room={editingRoom}
				onSaved={refetch}
			/>

			<Modal
				open={Boolean(renameSeat)}
				onClose={() => {
					if (!renaming) setRenameSeat(null);
				}}
				title={`Rename seat ${renameSeat?.label ?? ""}`}
				description="Choose a short, clear label students will see on the seat map (e.g. A1, B2 or Window-1)."
				size="sm"
				closeOnBackdrop={!renaming}
				footer={
					<>
						<Button
							variant="outline"
							onClick={() => setRenameSeat(null)}
							disabled={renaming}
						>
							Cancel
						</Button>
						<Button
							type="submit"
							form="rename-seat-form"
							loading={renaming}
						>
							Save label
						</Button>
					</>
				}
			>
				<form
					id="rename-seat-form"
					onSubmit={handleRenameSubmit(onRenameSubmit)}
					className="space-y-4"
					noValidate
				>
					<Input
						label="Seat label"
						required
						autoFocus
						maxLength={20}
						error={renameErrors.label?.message}
						{...registerRename("label")}
					/>
				</form>
			</Modal>

			<ConfirmModal
				open={Boolean(deleteRoom)}
				onClose={() => setDeleteRoom(null)}
				onConfirm={handleDeleteRoom}
				title={`Delete room ${deleteRoom?.roomNumber ?? ""}?`}
				description={
					<>
						<p>
							This removes the room and its {deleteRoom?.seats.length ?? 0} seats
							from your hostel.
						</p>
						<p className="mt-2">
							Rooms with active bookings cannot be deleted. Rooms with past
							bookings are archived and hidden instead.
						</p>
					</>
				}
				confirmLabel="Delete room"
				loading={deletingRoom}
			/>
		</div>
	);
}
