"use client";

import { forwardRef, type InputHTMLAttributes, useId } from "react";
import { cn } from "@/lib/cn";

export interface CheckboxProps
	extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
	label: string;
	error?: string;
	containerClassName?: string;
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
	function Checkbox({ label, error, className, containerClassName, id, ...props }, ref) {
		const generatedId = useId();
		const checkboxId = id ?? props.name ?? generatedId;

		return (
			<div className={cn("space-y-1", containerClassName)}>
				<label
					htmlFor={checkboxId}
					className="inline-flex cursor-pointer items-center gap-2.5 text-sm text-ink-800"
				>
					<input
						ref={ref}
						id={checkboxId}
						type="checkbox"
						className={cn(
							"h-4 w-4 rounded border-ink-300 text-brand-700 accent-brand-700 focus:ring-2 focus:ring-brand-500/30",
							className,
						)}
						{...props}
					/>
					<span>{label}</span>
				</label>
				{error ? (
					<p className="text-xs font-medium text-rose-600">{error}</p>
				) : null}
			</div>
		);
	},
);
