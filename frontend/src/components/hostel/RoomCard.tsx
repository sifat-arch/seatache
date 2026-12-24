"use client";

import {
	ArrowUpRight,
	Bath,
	Building2,
	Layers,
	Maximize2,
	Wind,
} from "lucide-react";
import { SeatBadge } from "@/components/hostel/SeatBadge";
import { cn } from "@/lib/cn";
import { getRoomTypeLabel } from "@/lib/constants";
import { formatCurrency } from "@/lib/format";
import type { RoomWithSeats, Seat } from "@/types";

const seatButtonClasses: Record<Seat["status"], string> = {
	AVAILABLE:
		"border-emerald-400/25 bg-emerald-400/10 hover:border-[#d8b276]/60 hover:bg-[#d8b276]/10",
	RESERVED: "cursor-not-allowed border-sky-300/20 bg-sky-400/10",
	OCCUPIED: "cursor-not-allowed border-violet-300/20 bg-violet-400/10",
	MAINTENANCE: "cursor-not-allowed border-amber-300/20 bg-amber-400/10",
};

export function RoomCard({
	room,
	onSelectSeat,
	interactive = false,
	selectedSeatId,
	className,
}: {
	room: RoomWithSeats;
	onSelectSeat?: (seat: Seat) => void;
	interactive?: boolean;
	selectedSeatId?: string | null;
	className?: string;
}) {
	const availableCount = room.seats.filter(
		(seat) => seat.status === "AVAILABLE",
	).length;

	return (
		<div
			className={cn(
		"rounded-2xl border border-white/10 bg-[#201e1a] p-5 text-white shadow-card",
				className,
			)}
		>
			<div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
				<div>
					<div className="flex flex-wrap items-center gap-2">
						<h3 className="text-base font-semibold text-white">
							Room {room.roomNumber}
						</h3>
						<span className="rounded-md bg-[#d8b276]/15 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[#e8c992]">
							{getRoomTypeLabel(room.type)}
						</span>
						<span className="inline-flex items-center gap-1 text-xs text-white/50">
							<Layers className="h-3.5 w-3.5" />
							Floor {room.floor}
						</span>
					</div>
				<div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-white/50">
						<span className="inline-flex items-center gap-1">
							<Maximize2 className="h-3.5 w-3.5" />
							{room.capacity} {room.capacity === 1 ? "seat" : "seats"}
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
					</div>
				</div>
				<div className="sm:text-right">
					<p className="text-lg font-bold text-[#e8c992]">
						{formatCurrency(room.monthlyRent)}
					<span className="text-xs font-normal text-white/45"> /month</span>
					</p>
					<p className="mt-0.5 text-xs font-medium text-emerald-700">
						{availableCount > 0
							? `${availableCount} ${availableCount === 1 ? "seat" : "seats"} available`
							: "No seats available"}
					</p>
				</div>
			</div>

			{room.description ? (
				<p className="mt-3 text-sm leading-relaxed text-white/60">
					{room.description}
				</p>
			) : null}

			<div className="mt-4 border-t border-white/10 pt-4">
				<div className="mb-2.5 flex items-center justify-between gap-2">
					<p className="text-xs font-semibold uppercase tracking-wide text-white/60">
						Seats
					</p>
					{interactive ? (
						<p className="text-xs text-white/40">
							Tap an available seat to apply
						</p>
					) : null}
				</div>
				<div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
					{room.seats.map((seat) => {
						const isAvailable = seat.status === "AVAILABLE";
						const clickable = isAvailable && Boolean(onSelectSeat);
						const selected = selectedSeatId === seat.id;
						return (
							<button
								key={seat.id}
								type="button"
								disabled={!clickable}
								onClick={() => {
									if (clickable && onSelectSeat) onSelectSeat(seat);
								}}
								title={
									isAvailable
										? interactive
											? `Apply for seat ${seat.label}`
											: "Available"
										: `Seat ${seat.label} is ${seat.status.toLowerCase()}`
								}
								className={cn(
									"flex flex-col items-start gap-1.5 rounded-xl border p-2.5 text-left transition",
									seatButtonClasses[seat.status],
									clickable &&
										"cursor-pointer hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d8b276]",
									!clickable && interactive && "cursor-default",
									selected && "ring-2 ring-[#d8b276] ring-offset-1 ring-offset-[#201e1a]",
								)}
							>
								<span className="flex w-full items-center justify-between gap-2">
									<span className="flex items-center gap-1.5 text-sm font-bold text-white">
										<Building2 className="h-3.5 w-3.5 text-[#d8b276]" />
										{seat.label}
									</span>
									{clickable ? (
										<ArrowUpRight className="h-3.5 w-3.5 text-emerald-600" />
									) : null}
								</span>
								<SeatBadge
									status={seat.status}
									className="!px-1.5 !py-0 !text-[9px]"
								/>
							</button>
						);
					})}
				</div>
			</div>
		</div>
	);
}
