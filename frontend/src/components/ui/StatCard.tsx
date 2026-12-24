import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type StatTone = "brand" | "blue" | "amber" | "purple" | "rose" | "slate";

const toneWrapper: Record<StatTone, string> = {
	brand: "bg-brand-50 text-brand-700",
	blue: "bg-sky-50 text-sky-700",
	amber: "bg-amber-50 text-amber-700",
	purple: "bg-violet-50 text-violet-700",
	rose: "bg-rose-50 text-rose-700",
	slate: "bg-ink-100 text-ink-700",
};

export function StatCard({
	label,
	value,
	icon: Icon,
	hint,
	tone = "brand",
	href,
	className,
}: {
	label: string;
	value: ReactNode;
	icon: LucideIcon;
	hint?: ReactNode;
	tone?: StatTone;
	href?: string;
	className?: string;
}) {
	const content = (
		<div className="flex items-start justify-between gap-4">
			<div className="min-w-0">
				<p className="text-xs font-semibold uppercase tracking-wide text-ink-500">
					{label}
				</p>
				<p className="mt-1.5 truncate text-2xl font-bold tracking-tight text-ink-900">
					{value}
				</p>
				{hint ? (
					<div className="mt-1.5 text-xs text-ink-500">{hint}</div>
				) : null}
			</div>
			<div
				className={cn(
					"flex h-11 w-11 shrink-0 items-center justify-center rounded-xl",
					toneWrapper[tone],
				)}
			>
				<Icon className="h-5 w-5" />
			</div>
		</div>
	);

	const base = cn(
		"rounded-2xl border border-ink-200 bg-white p-5 shadow-card",
		href && "transition hover:border-brand-200 hover:shadow-card-hover",
		className,
	);

	if (href) {
		return (
			<Link href={href} className={base}>
				{content}
			</Link>
		);
	}
	return <div className={base}>{content}</div>;
}
