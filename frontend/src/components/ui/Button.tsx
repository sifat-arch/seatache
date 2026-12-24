"use client";

import { Loader2 } from "lucide-react";
import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

export type ButtonVariant =
	| "primary"
	| "secondary"
	| "outline"
	| "ghost"
	| "danger"
	| "success";
export type ButtonSize = "sm" | "md" | "lg" | "icon";

const variantClasses: Record<ButtonVariant, string> = {
	primary:
		"bg-brand-700 text-white shadow-sm hover:bg-brand-800 active:bg-brand-900",
	secondary:
		"bg-brand-50 text-brand-800 ring-1 ring-inset ring-brand-200 hover:bg-brand-100",
	outline:
		"bg-white text-ink-800 ring-1 ring-inset ring-ink-300 hover:bg-ink-50",
	ghost: "bg-transparent text-ink-700 hover:bg-ink-100",
	danger: "bg-rose-600 text-white shadow-sm hover:bg-rose-700",
	success: "bg-emerald-600 text-white shadow-sm hover:bg-emerald-700",
};

const sizeClasses: Record<ButtonSize, string> = {
	sm: "h-9 px-3.5 text-xs",
	md: "h-10 px-4 text-sm",
	lg: "h-12 px-6 text-sm",
	icon: "h-10 w-10",
};

export const buttonBaseClasses =
	"inline-flex shrink-0 items-center justify-center gap-2 rounded-xl font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-60";

export function buttonClasses(
	variant: ButtonVariant = "primary",
	size: ButtonSize = "md",
	className?: string,
): string {
	return cn(
		buttonBaseClasses,
		variantClasses[variant],
		sizeClasses[size],
		className,
	);
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
	variant?: ButtonVariant;
	size?: ButtonSize;
	loading?: boolean;
}

export function Button({
	variant = "primary",
	size = "md",
	loading = false,
	className,
	children,
	disabled,
	type = "button",
	...props
}: ButtonProps) {
	return (
		<button
			type={type}
			className={buttonClasses(variant, size, className)}
			disabled={disabled || loading}
			{...props}
		>
			{loading ? (
				<Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
			) : null}
			{children}
		</button>
	);
}

interface ButtonLinkProps {
	href: string;
	variant?: ButtonVariant;
	size?: ButtonSize;
	className?: string;
	children: ReactNode;
	target?: string;
	rel?: string;
	onClick?: () => void;
	title?: string;
	"aria-label"?: string;
}

export function ButtonLink({
	href,
	variant = "primary",
	size = "md",
	className,
	children,
	...props
}: ButtonLinkProps) {
	return (
		<Link href={href} className={buttonClasses(variant, size, className)} {...props}>
			{children}
		</Link>
	);
}
