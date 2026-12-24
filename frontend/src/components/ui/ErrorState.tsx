import { AlertTriangle, RefreshCw } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";

export function ErrorState({
	title = "Something went wrong",
	message = "We could not load this data. Please try again.",
	onRetry,
	action,
	className,
}: {
	title?: string;
	message?: string;
	onRetry?: () => void;
	action?: ReactNode;
	className?: string;
}) {
	return (
		<div
			className={cn(
				"flex flex-col items-center justify-center rounded-2xl border border-rose-200 bg-rose-50/60 px-6 py-12 text-center",
				className,
			)}
			role="alert"
		>
			<div className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-100 text-rose-600">
				<AlertTriangle className="h-5 w-5" />
			</div>
			<h3 className="mt-4 text-base font-semibold text-ink-900">{title}</h3>
			<p className="mt-1.5 max-w-md text-sm leading-relaxed text-ink-600">
				{message}
			</p>
			<div className="mt-5 flex flex-wrap items-center justify-center gap-2">
				{onRetry ? (
					<Button variant="outline" size="sm" onClick={onRetry}>
						<RefreshCw className="h-3.5 w-3.5" />
						Try again
					</Button>
				) : null}
				{action}
			</div>
		</div>
	);
}
