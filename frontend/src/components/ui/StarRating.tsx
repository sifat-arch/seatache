"use client";

import { Star } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/cn";

const sizeClasses = {
	sm: "h-3.5 w-3.5",
	md: "h-5 w-5",
	lg: "h-7 w-7",
};

export function StarRating({
	value,
	onChange,
	size = "md",
	className,
}: {
	value: number;
	onChange?: (value: number) => void;
	size?: "sm" | "md" | "lg";
	className?: string;
}) {
	const [hovered, setHovered] = useState<number | null>(null);
	const iconSize = sizeClasses[size];

	if (!onChange) {
		const rounded = Math.round(value);
		return (
			<span
				className={cn("inline-flex items-center gap-0.5", className)}
				aria-label={`${value} out of 5 stars`}
			>
				{[1, 2, 3, 4, 5].map((star) => (
					<Star
						key={star}
						className={cn(
							iconSize,
							star <= rounded
								? "fill-amber-400 text-amber-400"
								: "fill-transparent text-ink-300",
						)}
						aria-hidden="true"
					/>
				))}
			</span>
		);
	}

	const displayValue = hovered ?? value;

	return (
		<span
			className={cn("inline-flex items-center gap-1", className)}
			role="radiogroup"
			aria-label="Rating"
			onMouseLeave={() => setHovered(null)}
		>
			{[1, 2, 3, 4, 5].map((star) => (
				<button
					key={star}
					type="button"
					role="radio"
					aria-checked={value === star}
					aria-label={`${star} star${star > 1 ? "s" : ""}`}
					onClick={() => onChange(star)}
					onMouseEnter={() => setHovered(star)}
					className="rounded-md p-0.5 transition hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
				>
					<Star
						className={cn(
							iconSize,
							star <= displayValue
								? "fill-amber-400 text-amber-400"
								: "fill-transparent text-ink-300",
						)}
						aria-hidden="true"
					/>
				</button>
			))}
		</span>
	);
}
