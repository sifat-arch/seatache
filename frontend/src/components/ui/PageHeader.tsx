import type { ReactNode } from "react";

export function PageHeader({
	title,
	description,
	actions,
	eyebrow,
}: {
	title: string;
	description?: string;
	actions?: ReactNode;
	eyebrow?: string;
}) {
	return (
		<div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
			<div>
				{eyebrow ? (
					<p className="text-xs font-semibold uppercase tracking-wider text-brand-700">
						{eyebrow}
					</p>
				) : null}
				<h1 className="mt-1 text-2xl font-bold tracking-tight text-ink-900 sm:text-3xl">
					{title}
				</h1>
				{description ? (
					<p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-ink-500">
						{description}
					</p>
				) : null}
			</div>
			{actions ? (
				<div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
			) : null}
		</div>
	);
}
