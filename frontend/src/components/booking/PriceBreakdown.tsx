import { formatCurrency, toNumber } from "@/lib/format";
import type { DecimalLike } from "@/types";

export function PriceBreakdown({
	monthlyRent,
	admissionFee,
	totalAmount,
	className,
}: {
	monthlyRent: DecimalLike;
	admissionFee: DecimalLike;
	totalAmount?: DecimalLike;
	className?: string;
}) {
	const total =
		totalAmount !== undefined
			? toNumber(totalAmount)
			: toNumber(monthlyRent) + toNumber(admissionFee);

	return (
		<div
			className={`rounded-xl border border-ink-200 bg-ink-50/70 p-4 ${className ?? ""}`}
		>
			<div className="space-y-2.5 text-sm">
				<div className="flex items-center justify-between gap-4">
					<span className="text-ink-600">First month&apos;s rent</span>
					<span className="font-medium text-ink-900">
						{formatCurrency(monthlyRent)}
					</span>
				</div>
				<div className="flex items-center justify-between gap-4">
					<span className="text-ink-600">Admission fee (one-time)</span>
					<span className="font-medium text-ink-900">
						{formatCurrency(admissionFee)}
					</span>
				</div>
				<div className="flex items-center justify-between gap-4 border-t border-dashed border-ink-300 pt-2.5">
					<span className="font-semibold text-ink-900">Total due today</span>
					<span className="text-base font-bold text-brand-800">
						{formatCurrency(total)}
					</span>
				</div>
			</div>
		</div>
	);
}
