import { getSeatStatusLabel } from "@/lib/constants";
import type { SeatStatus } from "@/types";

const seatToneClasses: Record<SeatStatus, string> = {
	AVAILABLE: "bg-emerald-50 text-emerald-800 ring-emerald-200",
	RESERVED: "bg-sky-50 text-sky-800 ring-sky-200",
	OCCUPIED: "bg-violet-50 text-violet-700 ring-violet-200",
	MAINTENANCE: "bg-amber-50 text-amber-800 ring-amber-200",
};

const seatDotClasses: Record<SeatStatus, string> = {
	AVAILABLE: "bg-emerald-500",
	RESERVED: "bg-sky-500",
	OCCUPIED: "bg-violet-500",
	MAINTENANCE: "bg-amber-500",
};

export function SeatBadge({
	status,
	className = "",
}: {
	status: SeatStatus;
	className?: string;
}) {
	return (
		<span
			className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ring-1 ring-inset ${seatToneClasses[status] ?? "bg-slate-100 text-slate-700 ring-slate-200"} ${className}`}
		>
			<span
				className={`h-1.5 w-1.5 rounded-full ${seatDotClasses[status] ?? "bg-slate-400"}`}
				aria-hidden="true"
			/>
			{getSeatStatusLabel(status)}
		</span>
	);
}

export function SeatLegend({ className = "" }: { className?: string }) {
	const statuses: SeatStatus[] = [
		"AVAILABLE",
		"RESERVED",
		"OCCUPIED",
		"MAINTENANCE",
	];
	return (
		<div
			className={`flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-ink-600 ${className}`}
		>
			{statuses.map((status) => (
				<span key={status} className="inline-flex items-center gap-1.5">
					<span
						className={`h-2 w-2 rounded-full ${seatDotClasses[status]}`}
						aria-hidden="true"
					/>
					{getSeatStatusLabel(status)}
				</span>
			))}
		</div>
	);
}
