"use client";

import { forwardRef, type SelectHTMLAttributes, useId } from "react";
import { cn } from "@/lib/cn";

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
	label?: string;
	error?: string;
	hint?: string;
	containerClassName?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
	function Select(
		{ label, error, hint, className, containerClassName, id, children, ...props },
		ref,
	) {
		const generatedId = useId();
		const selectId = id ?? props.name ?? generatedId;
		const describedBy = error
			? `${selectId}-error`
			: hint
				? `${selectId}-hint`
				: undefined;

		return (
			<div className={cn("space-y-1.5", containerClassName)}>
				{label ? (
					<label
						htmlFor={selectId}
						className="block text-sm font-medium text-ink-800"
					>
						{label}
						{props.required ? <span className="text-rose-500"> *</span> : null}
					</label>
				) : null}
				<select
					ref={ref}
					id={selectId}
					aria-invalid={Boolean(error)}
					aria-describedby={describedBy}
					className={cn(
						"h-10 w-full appearance-none rounded-xl border bg-white bg-[url('data:image/svg+xml;charset=utf-8,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2216%22 height=%2216%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%2365728e%22 stroke-width=%222%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22m6 9 6 6 6-6%22/%3E%3C/svg%3E')] bg-[length:16px_16px] bg-[right_0.75rem_center] bg-no-repeat px-3.5 pr-10 text-sm text-ink-900 shadow-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/25 disabled:cursor-not-allowed disabled:bg-ink-50",
						error ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20" : "border-ink-300",
						className,
					)}
					{...props}
				>
					{children}
				</select>
				{error ? (
					<p id={`${selectId}-error`} className="text-xs font-medium text-rose-600">
						{error}
					</p>
				) : hint ? (
					<p id={`${selectId}-hint`} className="text-xs text-ink-500">
						{hint}
					</p>
				) : null}
			</div>
		);
	},
);
