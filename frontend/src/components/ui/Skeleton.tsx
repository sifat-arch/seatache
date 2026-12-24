import { cn } from "@/lib/cn";

export function Skeleton({ className }: { className?: string }) {
	return (
		<div
			className={cn("animate-pulse rounded-lg bg-[#302d26]", className)}
			aria-hidden="true"
		/>
	);
}

export function HostelCardSkeleton() {
	return (
		<div className="overflow-hidden rounded-2xl border border-white/10 bg-[#201e1a] shadow-card">
			<Skeleton className="h-48 w-full rounded-none" />
			<div className="space-y-3 p-5">
				<Skeleton className="h-4 w-24" />
				<Skeleton className="h-6 w-3/4" />
				<Skeleton className="h-4 w-1/2" />
				<div className="flex gap-2 pt-1">
					<Skeleton className="h-6 w-16 rounded-full" />
					<Skeleton className="h-6 w-20 rounded-full" />
					<Skeleton className="h-6 w-14 rounded-full" />
				</div>
				<div className="flex items-center justify-between border-t border-white/10 pt-4">
					<Skeleton className="h-6 w-24" />
					<Skeleton className="h-9 w-28 rounded-xl" />
				</div>
			</div>
		</div>
	);
}

export function ListSkeleton({
	rows = 4,
	className,
}: {
	rows?: number;
	className?: string;
}) {
	return (
		<div className={cn("space-y-4", className)}>
			{Array.from({ length: rows }).map((_, index) => (
				<div
					key={index}
					className="rounded-2xl border border-ink-200 bg-white p-5 shadow-card"
				>
					<div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
						<div className="space-y-2.5">
							<Skeleton className="h-5 w-48" />
							<Skeleton className="h-4 w-64 max-w-full" />
							<Skeleton className="h-4 w-36" />
						</div>
						<div className="flex gap-2">
							<Skeleton className="h-7 w-20 rounded-full" />
							<Skeleton className="h-9 w-24 rounded-xl" />
						</div>
					</div>
				</div>
			))}
		</div>
	);
}

export function StatsSkeleton({ count = 4 }: { count?: number }) {
	return (
		<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
			{Array.from({ length: count }).map((_, index) => (
				<div
					key={index}
					className="rounded-2xl border border-ink-200 bg-white p-5 shadow-card"
				>
					<div className="flex items-start justify-between gap-4">
						<div className="space-y-3">
							<Skeleton className="h-4 w-24" />
							<Skeleton className="h-8 w-20" />
							<Skeleton className="h-3 w-28" />
						</div>
						<Skeleton className="h-11 w-11 rounded-xl" />
					</div>
				</div>
			))}
		</div>
	);
}
