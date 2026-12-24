"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarDays, Info } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { PriceBreakdown } from "@/components/booking/PriceBreakdown";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { api, getErrorMessage } from "@/lib/api";
import { getRoomTypeLabel } from "@/lib/constants";
import { formatCurrency, getTodayInputValue } from "@/lib/format";
import {
	bookingCreateSchema,
	type BookingCreateFormValues,
} from "@/lib/validations";
import type {
	ApiEnvelope,
	Booking,
	DecimalLike,
	RoomWithSeats,
	Seat,
} from "@/types";

export function ApplyModal({
	open,
	onClose,
	seat,
	room,
	hostel,
	onApplied,
}: {
	open: boolean;
	onClose: () => void;
	seat: Seat | null;
	room: RoomWithSeats | null;
	hostel: {
		id: string;
		name: string;
		admissionFee: DecimalLike;
	};
	onApplied: (booking: Booking) => void;
}) {
	const [serverError, setServerError] = useState<string | null>(null);

	const {
		register,
		handleSubmit,
		reset,
		formState: { errors, isSubmitting },
	} = useForm<BookingCreateFormValues>({
		resolver: zodResolver(bookingCreateSchema),
		defaultValues: {
			moveInDate: getTodayInputValue(),
			durationMonths: 1,
			note: "",
		},
	});

	useEffect(() => {
		if (open) {
			setServerError(null);
			reset({
				moveInDate: getTodayInputValue(),
				durationMonths: 1,
				note: "",
			});
		}
	}, [open, seat?.id, reset]);

	if (!seat || !room) return null;

	const onSubmit = async (values: BookingCreateFormValues) => {
		setServerError(null);
		try {
			const response = await api.post<ApiEnvelope<Booking>>("/bookings", {
				seatId: seat.id,
				moveInDate: values.moveInDate,
				durationMonths: values.durationMonths,
				note: values.note?.trim() || undefined,
			});
			toast.success("Application submitted! The manager will review it soon.");
			onApplied(response.data.data);
		} catch (error) {
			const message = getErrorMessage(error);
			setServerError(message);
			toast.error(message);
		}
	};

	const today = getTodayInputValue();

	return (
		<Modal
			open={open}
			onClose={onClose}
			title={`Apply for Seat ${seat.label}`}
			description="Your application goes to the hostel manager. No payment is needed yet."
			size="lg"
			closeOnBackdrop={!isSubmitting}
			footer={
				<>
					<Button variant="outline" onClick={onClose} disabled={isSubmitting}>
						Cancel
					</Button>
					<Button
						type="submit"
						form="apply-booking-form"
						loading={isSubmitting}
					>
						Submit application
					</Button>
				</>
			}
		>
			<form
				id="apply-booking-form"
				onSubmit={handleSubmit(onSubmit)}
				className="space-y-5"
				noValidate
			>
				<div className="rounded-xl border border-brand-200 bg-brand-50/70 p-4">
					<p className="text-sm font-semibold text-ink-900">{hostel.name}</p>
					<div className="mt-2 grid gap-2 text-xs text-ink-600 sm:grid-cols-3">
						<div>
							<p className="text-[11px] uppercase tracking-wide text-ink-400">
								Room
							</p>
							<p className="mt-0.5 font-medium text-ink-800">
								{room.roomNumber} · {getRoomTypeLabel(room.type)}
							</p>
						</div>
						<div>
							<p className="text-[11px] uppercase tracking-wide text-ink-400">
								Seat
							</p>
							<p className="mt-0.5 font-medium text-ink-800">Seat {seat.label}</p>
						</div>
						<div>
							<p className="text-[11px] uppercase tracking-wide text-ink-400">
								Monthly rent
							</p>
							<p className="mt-0.5 font-medium text-ink-800">
								{formatCurrency(room.monthlyRent)}
							</p>
						</div>
					</div>
				</div>

				<div className="grid gap-4 sm:grid-cols-2">
					<Input
						label="Move-in date"
						type="date"
						min={today}
						required
						error={errors.moveInDate?.message}
						{...register("moveInDate")}
					/>
					<Select
						label="Duration"
						required
						error={errors.durationMonths?.message}
						{...register("durationMonths", { valueAsNumber: true })}
					>
						{Array.from({ length: 12 }, (_, index) => index + 1).map(
							(months) => (
								<option key={months} value={months}>
									{months} {months === 1 ? "month" : "months"}
								</option>
							),
						)}
					</Select>
				</div>

				<Textarea
					label="Note to manager (optional)"
					rows={3}
					placeholder="Tell the manager about your university, preferred move-in time, or any questions."
					hint="Maximum 1000 characters."
					error={errors.note?.message}
					{...register("note")}
				/>

				<PriceBreakdown
					monthlyRent={room.monthlyRent}
					admissionFee={hostel.admissionFee}
				/>

				<div className="flex items-start gap-2.5 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-3 text-xs leading-relaxed text-sky-800">
					<Info className="mt-0.5 h-4 w-4 shrink-0" />
					<p>
						After the manager approves, the seat is reserved for you for 24
						hours so you can pay securely through Stripe. If approved, the
						amount above is due within that window.
					</p>
				</div>

				<div className="flex items-center gap-2 text-xs text-ink-400">
					<CalendarDays className="h-3.5 w-3.5" />
					You can cancel or edit this application while it is pending.
				</div>

				{serverError ? (
					<div
						role="alert"
						className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
					>
						{serverError}
					</div>
				) : null}
			</form>
		</Modal>
	);
}
