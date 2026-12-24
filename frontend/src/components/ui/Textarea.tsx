"use client";

import { forwardRef, type TextareaHTMLAttributes, useId } from "react";
import { cn } from "@/lib/cn";

export interface TextareaProps
	extends TextareaHTMLAttributes<HTMLTextAreaElement> {
	label?: string;
	error?: string;
	hint?: string;
	containerClassName?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
	function Textarea(
		{ label, error, hint, className, containerClassName, id, ...props },
		ref,
	) {
		const generatedId = useId();
		const textareaId = id ?? props.name ?? generatedId;
		const describedBy = error
			? `${textareaId}-error`
			: hint
				? `${textareaId}-hint`
				: undefined;

		return (
			<div className={cn("space-y-1.5", containerClassName)}>
				{label ? (
					<label
						htmlFor={textareaId}
						className="block text-sm font-medium text-ink-800"
					>
						{label}
						{props.required ? <span className="text-rose-500"> *</span> : null}
					</label>
				) : null}
				<textarea
					ref={ref}
					id={textareaId}
					aria-invalid={Boolean(error)}
					aria-describedby={describedBy}
					className={cn(
						"min-h-24 w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-ink-900 shadow-sm outline-none transition placeholder:text-ink-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/25 disabled:cursor-not-allowed disabled:bg-ink-50",
						error ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20" : "border-ink-300",
						className,
					)}
					{...props}
				/>
				{error ? (
					<p
						id={`${textareaId}-error`}
						className="text-xs font-medium text-rose-600"
					>
						{error}
					</p>
				) : hint ? (
					<p id={`${textareaId}-hint`} className="text-xs text-ink-500">
						{hint}
					</p>
				) : null}
			</div>
		);
	},
);
