import { Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";

export function Spinner({
	className,
	label,
}: {
	className?: string;
	label?: string;
}) {
	return (
		<div
			className={cn(
				"inline-flex items-center gap-2 text-sm text-ink-500",
				className,
			)}
			role="status"
		>
			<Loader2 className="h-4 w-4 animate-spin text-brand-600" />
			{label ? <span>{label}</span> : <span className="sr-only">Loading</span>}
		</div>
	);
}

export function PageLoader({ label = "Loading…" }: { label?: string }) {
	return (
		<div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 bg-[#151412] px-4 text-center">
			<div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#d8b276]/20 bg-[#d8b276]/10">
				<Loader2 className="h-6 w-6 animate-spin text-[#d8b276]" />
			</div>
			<p className="text-sm font-medium text-ink-500">{label}</p>
		</div>
	);
}

export function FullScreenLoader({ label = "Loading…" }: { label?: string }) {
	return (
		<div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#151412] px-4 text-center text-white">
			<div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#d8b276]/40 bg-[#d8b276]/10 text-[#e8c992] shadow-lg shadow-black/20">
				<span className="font-serif text-xl font-bold">N</span>
			</div>
			<div className="flex items-center gap-2 text-sm font-medium text-white/60">
				<Loader2 className="h-4 w-4 animate-spin text-[#d8b276]" />
				{label}
			</div>
		</div>
	);
}
