import {
	BOOKING_STATUS_LABELS,
	BOOKING_STATUS_OPTIONS,
} from "@/lib/constants";
import { cn } from "@/lib/cn";
import type { BookingStatusCounts } from "@/types";

const barColors: Record<keyof BookingStatusCounts, string> = {
	PENDING: "bg-amber-500",
	APPROVED: "bg-sky-500",
	PAID: "bg-emerald-500",
	COMPLETED: "bg-violet-500",
	REJECTED: "bg-rose-500",
	CANCELLED: "bg-slate-400",
	EXPIRED: "bg-rose-400",
};

export function BookingStatusBreakdown({
	counts,
}: {
	counts: BookingStatusCounts;
}) {
	const total = BOOKING_STATUS_OPTIONS.reduce(
		(sum, status) => sum + (counts[status] ?? 0),
		0,
	);

	return (
		<div className="space-y-3.5">
			{BOOKING_STATUS_OPTIONS.map((status) => {
				const count = counts[status] ?? 0;
				const percent = total > 0 ? Math.round((count / total) * 100) : 0;
				return (
					<div key={status}>
						<div className="flex items-center justify-between gap-3 text-sm">
							<span className="inline-flex items-center gap-2 text-ink-600">
								<span
									className={cn(
										"h-2 w-2 rounded-full",
										barColors[status],
									)}
								/>
								{BOOKING_STATUS_LABELS[status]}
							</span>
							<span className="font-semibold text-ink-900">{count}</span>
						</div>
						<div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink-100">
							<div
								className={cn("h-full rounded-full", barColors[status])}
								style={{ width: `${percent}%` }}
							/>
						</div>
					</div>
				);
			})}
		</div>
	);
}
