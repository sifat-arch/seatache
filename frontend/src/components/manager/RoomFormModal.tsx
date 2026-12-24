"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { api, getErrorMessage } from "@/lib/api";
import {
	ROOM_TYPE_LABELS,
	ROOM_TYPE_OPTIONS,
} from "@/lib/constants";
import {
	roomCreateSchema,
	roomUpdateSchema,
	type RoomCreateFormValues,
	type RoomUpdateFormValues,
} from "@/lib/validations";
import type { ApiEnvelope, RoomType, RoomWithSeats } from "@/types";

export function RoomFormModal({
	open,
	onClose,
	hostelId,
	room,
	onSaved,
}: {
	open: boolean;
	onClose: () => void;
	hostelId: string;
	room: RoomWithSeats | null;
	onSaved: () => Promise<unknown>;
}) {
	const isEdit = Boolean(room);
	const [serverError, setServerError] = useState<string | null>(null);

	const createForm = useForm<RoomCreateFormValues>({
		resolver: zodResolver(roomCreateSchema),
		defaultValues: {
			roomNumber: "",
			floor: 0,
			type: "DOUBLE",
			capacity: 2,
			monthlyRent: 100,
			attachedBath: false,
			balcony: false,
			description: "",
		},
	});

	const editForm = useForm<RoomUpdateFormValues>({
		resolver: zodResolver(roomUpdateSchema),
		defaultValues: {
			roomNumber: "",
			floor: 0,
			type: "DOUBLE",
			monthlyRent: 100,
			attachedBath: false,
			balcony: false,
			description: "",
		},
	});

	useEffect(() => {
		if (!open) return;
		setServerError(null);
		if (room) {
			editForm.reset({
				roomNumber: room.roomNumber,
				floor: room.floor,
				type: room.type,
				monthlyRent: Number(room.monthlyRent),
				attachedBath: room.attachedBath,
				balcony: room.balcony,
				description: room.description ?? "",
			});
		} else {
			createForm.reset({
				roomNumber: "",
				floor: 0,
				type: "DOUBLE",
				capacity: 2,
				monthlyRent: 100,
				attachedBath: false,
				balcony: false,
				description: "",
			});
		}
	}, [open, room, createForm, editForm]);

	const onCreate = async (values: RoomCreateFormValues) => {
		setServerError(null);
		try {
			const response = await api.post<ApiEnvelope<RoomWithSeats>>(
				`/hostels/${hostelId}/rooms`,
				{
					roomNumber: values.roomNumber.trim(),
					floor: values.floor,
					type: values.type,
					capacity: values.capacity,
					monthlyRent: values.monthlyRent,
					attachedBath: values.attachedBath,
					balcony: values.balcony,
					description: values.description?.trim() || null,
				},
			);
			const created = response.data.data;
			toast.success(
				`Room ${created.roomNumber} created with ${created.seats.length} ${created.seats.length === 1 ? "seat" : "seats"}.`,
			);
			await onSaved();
			onClose();
		} catch (error) {
			const message = getErrorMessage(error, "Could not create this room.");
			setServerError(message);
			toast.error(message);
		}
	};

	const onEdit = async (values: RoomUpdateFormValues) => {
		if (!room) return;
		setServerError(null);
		try {
			await api.patch<ApiEnvelope<RoomWithSeats>>(`/rooms/${room.id}`, {
				roomNumber: values.roomNumber.trim(),
				floor: values.floor,
				type: values.type,
				monthlyRent: values.monthlyRent,
				attachedBath: values.attachedBath,
				balcony: values.balcony,
				description: values.description?.trim() || null,
			});
			toast.success(`Room ${values.roomNumber.trim()} updated.`);
			await onSaved();
			onClose();
		} catch (error) {
			const message = getErrorMessage(error, "Could not update this room.");
			setServerError(message);
			toast.error(message);
		}
	};

	const submitting = isEdit
		? editForm.formState.isSubmitting
		: createForm.formState.isSubmitting;

	return (
		<Modal
			open={open}
			onClose={() => {
				if (!submitting) onClose();
			}}
			title={isEdit ? `Edit room ${room?.roomNumber ?? ""}` : "Add a new room"}
			description={
				isEdit
					? "Update rent, type or facilities. Capacity is fixed after creation."
					: "Seats are generated automatically based on the capacity you choose."
			}
			size="lg"
			closeOnBackdrop={!submitting}
			footer={
				<>
					<Button variant="outline" onClick={onClose} disabled={submitting}>
						Cancel
					</Button>
					<Button
						type="submit"
						form="room-form"
						loading={submitting}
					>
						{isEdit ? "Save changes" : "Create room"}
					</Button>
				</>
			}
		>
			{isEdit ? (
				<form
					id="room-form"
					onSubmit={editForm.handleSubmit(onEdit)}
					className="space-y-4"
					noValidate
				>
					<div className="grid gap-4 sm:grid-cols-2">
						<Input
							label="Room number"
							required
							placeholder="e.g. 101"
							error={editForm.formState.errors.roomNumber?.message}
							{...editForm.register("roomNumber")}
						/>
						<Input
							label="Floor"
							type="number"
							required
							error={editForm.formState.errors.floor?.message}
							{...editForm.register("floor", { valueAsNumber: true })}
						/>
						<Select
							label="Room type"
							required
							error={editForm.formState.errors.type?.message}
							{...editForm.register("type")}
						>
							{ROOM_TYPE_OPTIONS.map((type: RoomType) => (
								<option key={type} value={type}>
									{ROOM_TYPE_LABELS[type]}
								</option>
							))}
						</Select>
						<Input
							label="Monthly rent per seat (USD)"
							type="number"
							min={0.01}
							step="0.01"
							required
							error={editForm.formState.errors.monthlyRent?.message}
							{...editForm.register("monthlyRent", { valueAsNumber: true })}
						/>
					</div>
					<div className="flex flex-wrap gap-5">
						<Checkbox
							label="Attached bathroom"
							{...editForm.register("attachedBath")}
						/>
						<Checkbox label="Balcony" {...editForm.register("balcony")} />
					</div>
					<Textarea
						label="Description (optional)"
						rows={3}
						placeholder="Anything students should know about this room."
						error={editForm.formState.errors.description?.message}
						{...editForm.register("description")}
					/>
					<div className="rounded-xl bg-ink-50 px-3.5 py-3 text-xs text-ink-500">
						Capacity:{" "}
						<span className="font-semibold text-ink-800">
							{room?.capacity} {room?.capacity === 1 ? "seat" : "seats"}
						</span>{" "}
						· {room?.seats.length ?? 0} seats currently generated. Capacity cannot
						be changed after creation.
					</div>
					{serverError ? (
						<div
							role="alert"
							className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
						>
							{serverError}
						</div>
					) : null}
				</form>
			) : (
				<form
					id="room-form"
					onSubmit={createForm.handleSubmit(onCreate)}
					className="space-y-4"
					noValidate
				>
					<div className="grid gap-4 sm:grid-cols-2">
						<Input
							label="Room number"
							required
							placeholder="e.g. 101"
							hint="Must be unique within this hostel."
							error={createForm.formState.errors.roomNumber?.message}
							{...createForm.register("roomNumber")}
						/>
						<Input
							label="Floor"
							type="number"
							required
							error={createForm.formState.errors.floor?.message}
							{...createForm.register("floor", { valueAsNumber: true })}
						/>
						<Select
							label="Room type"
							required
							error={createForm.formState.errors.type?.message}
							{...createForm.register("type")}
						>
							{ROOM_TYPE_OPTIONS.map((type: RoomType) => (
								<option key={type} value={type}>
									{ROOM_TYPE_LABELS[type]}
								</option>
							))}
						</Select>
						<Input
							label="Capacity (seats)"
							type="number"
							min={1}
							max={52}
							required
							hint="Seats A, B, C… are generated automatically."
							error={createForm.formState.errors.capacity?.message}
							{...createForm.register("capacity", { valueAsNumber: true })}
						/>
						<Input
							label="Monthly rent per seat (USD)"
							type="number"
							min={0.01}
							step="0.01"
							required
							error={createForm.formState.errors.monthlyRent?.message}
							{...createForm.register("monthlyRent", { valueAsNumber: true })}
						/>
					</div>
					<div className="flex flex-wrap gap-5">
						<Checkbox
							label="Attached bathroom"
							{...createForm.register("attachedBath")}
						/>
						<Checkbox label="Balcony" {...createForm.register("balcony")} />
					</div>
					<Textarea
						label="Description (optional)"
						rows={3}
						placeholder="Anything students should know about this room."
						error={createForm.formState.errors.description?.message}
						{...createForm.register("description")}
					/>
					{serverError ? (
						<div
							role="alert"
							className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
						>
							{serverError}
						</div>
					) : null}
				</form>
			)}
		</Modal>
	);
}
