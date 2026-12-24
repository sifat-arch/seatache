"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";

function getPageItems(page: number, totalPages: number): (number | "ellipsis")[] {
	if (totalPages <= 7) {
		return Array.from({ length: totalPages }, (_, index) => index + 1);
	}

	const pages = new Set<number>([1, totalPages, page, page - 1, page + 1]);
	if (page <= 3) {
		pages.add(2);
		pages.add(3);
		pages.add(4);
	}
	if (page >= totalPages - 2) {
		pages.add(totalPages - 1);
		pages.add(totalPages - 2);
		pages.add(totalPages - 3);
	}

	const sorted = Array.from(pages)
		.filter((value) => value >= 1 && value <= totalPages)
		.sort((a, b) => a - b);

	const items: (number | "ellipsis")[] = [];
	for (let index = 0; index < sorted.length; index += 1) {
		const current = sorted[index];
		const previous = sorted[index - 1];
		if (index > 0 && previous !== undefined && current - previous > 1) {
			items.push("ellipsis");
		}
		items.push(current);
	}
	return items;
}

export function Pagination({
	page,
	totalPages,
	onPageChange,
	className,
}: {
	page: number;
	totalPages: number;
	onPageChange: (page: number) => void;
	className?: string;
}) {
	if (totalPages <= 1) return null;
	const items = getPageItems(page, totalPages);

	return (
		<nav
			aria-label="Pagination"
			className={cn("flex items-center justify-center gap-1.5", className)}
		>
			<button
				type="button"
				onClick={() => onPageChange(page - 1)}
				disabled={page <= 1}
				aria-label="Previous page"
				className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-ink-200 bg-white text-ink-600 transition hover:bg-ink-50 disabled:cursor-not-allowed disabled:opacity-40"
			>
				<ChevronLeft className="h-4 w-4" />
			</button>

			{items.map((item, index) =>
				item === "ellipsis" ? (
					<span
						key={`ellipsis-${index}`}
						className="px-1.5 text-sm text-ink-400"
					>
						…
					</span>
				) : (
					<button
						key={item}
						type="button"
						onClick={() => onPageChange(item)}
						aria-current={item === page ? "page" : undefined}
						className={cn(
							"inline-flex h-9 min-w-9 items-center justify-center rounded-xl px-2.5 text-sm font-medium transition",
							item === page
								? "bg-brand-700 text-white shadow-sm"
								: "border border-ink-200 bg-white text-ink-700 hover:bg-ink-50",
						)}
					>
						{item}
					</button>
				),
			)}

			<button
				type="button"
				onClick={() => onPageChange(page + 1)}
				disabled={page >= totalPages}
				aria-label="Next page"
				className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-ink-200 bg-white text-ink-600 transition hover:bg-ink-50 disabled:cursor-not-allowed disabled:opacity-40"
			>
				<ChevronRight className="h-4 w-4" />
			</button>
		</nav>
	);
}
