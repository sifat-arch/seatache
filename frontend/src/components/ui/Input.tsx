"use client";

import { forwardRef, type InputHTMLAttributes, type ReactNode, useId } from "react";
import { cn } from "@/lib/cn";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
	label?: string;
	error?: string;
	hint?: string;
	endAdornment?: ReactNode;
	containerClassName?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
	{
		label,
		error,
		hint,
		endAdornment,
		className,
		containerClassName,
		id,
		...props
	},
	ref,
) {
	const generatedId = useId();
	const inputId = id ?? props.name ?? generatedId;
	const describedBy = error
		? `${inputId}-error`
		: hint
			? `${inputId}-hint`
			: undefined;

	return (
		<div className={cn("space-y-1.5", containerClassName)}>
			{label ? (
				<label
					htmlFor={inputId}
					className="block text-sm font-medium text-ink-800"
				>
					{label}
					{props.required ? <span className="text-rose-500"> *</span> : null}
				</label>
			) : null}
			<div className="relative">
				<input
					ref={ref}
					id={inputId}
					aria-invalid={Boolean(error)}
					aria-describedby={describedBy}
					className={cn(
						"h-10 w-full rounded-xl border bg-white px-3.5 text-sm text-ink-900 shadow-sm outline-none transition placeholder:text-ink-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/25 disabled:cursor-not-allowed disabled:bg-ink-50 disabled:text-ink-500",
						error ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20" : "border-ink-300",
						endAdornment ? "pr-11" : undefined,
						className,
					)}
					{...props}
				/>
				{endAdornment ? (
					<div className="absolute inset-y-0 right-0 flex items-center pr-2">
						{endAdornment}
					</div>
				) : null}
			</div>
			{error ? (
				<p id={`${inputId}-error`} className="text-xs font-medium text-rose-600">
					{error}
				</p>
			) : hint ? (
				<p id={`${inputId}-hint`} className="text-xs text-ink-500">
					{hint}
				</p>
			) : null}
		</div>
	);
});
