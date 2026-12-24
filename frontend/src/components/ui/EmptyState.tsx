import { Inbox, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function EmptyState({
	icon: Icon = Inbox,
	title,
	description,
	action,
	className,
}: {
	icon?: LucideIcon;
	title: string;
	description?: string;
	action?: ReactNode;
	className?: string;
}) {
	return (
		<div
			className={cn(
				"flex flex-col items-center justify-center rounded-2xl border border-dashed border-ink-300 bg-white px-6 py-14 text-center",
				className,
			)}
		>
			<div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-ink-100 text-ink-500">
				<Icon className="h-6 w-6" />
			</div>
			<h3 className="mt-4 text-base font-semibold text-ink-900">{title}</h3>
			{description ? (
				<p className="mt-1.5 max-w-md text-sm leading-relaxed text-ink-500">
					{description}
				</p>
			) : null}
			{action ? <div className="mt-5">{action}</div> : null}
		</div>
	);
}
