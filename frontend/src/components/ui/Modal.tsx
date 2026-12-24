"use client";

import { X } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/cn";

type ModalSize = "sm" | "md" | "lg" | "xl";

const sizeClasses: Record<ModalSize, string> = {
	sm: "sm:max-w-md",
	md: "sm:max-w-lg",
	lg: "sm:max-w-2xl",
	xl: "sm:max-w-4xl",
};

export function Modal({
	open,
	onClose,
	title,
	description,
	children,
	footer,
	size = "md",
	closeOnBackdrop = true,
}: {
	open: boolean;
	onClose: () => void;
	title: string;
	description?: string;
	children: ReactNode;
	footer?: ReactNode;
	size?: ModalSize;
	closeOnBackdrop?: boolean;
}) {
	const [mounted, setMounted] = useState(false);

	useEffect(() => {
		setMounted(true);
	}, []);

	useEffect(() => {
		if (!open) return;
		const previousOverflow = document.body.style.overflow;
		document.body.style.overflow = "hidden";

		const handleKeyDown = (event: KeyboardEvent) => {
			if (event.key === "Escape") onClose();
		};
		window.addEventListener("keydown", handleKeyDown);

		return () => {
			document.body.style.overflow = previousOverflow;
			window.removeEventListener("keydown", handleKeyDown);
		};
	}, [open, onClose]);

	if (!mounted || !open) return null;

	return createPortal(
		<div
			className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-4"
			role="dialog"
			aria-modal="true"
			aria-label={title}
		>
			<button
				type="button"
				tabIndex={-1}
				aria-label="Close dialog backdrop"
				className="absolute inset-0 cursor-default bg-ink-950/60 backdrop-blur-sm animate-fade-in"
				onClick={closeOnBackdrop ? onClose : undefined}
			/>
			<div
				className={cn(
					"premium-modal relative z-10 flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl border border-white/10 bg-[#1c1a17] text-white shadow-2xl animate-scale-in sm:rounded-2xl",
					sizeClasses[size],
				)}
			>
				<div className="flex items-start justify-between gap-4 border-b border-white/10 px-5 py-4 sm:px-6">
					<div>
						<h2 className="font-serif text-lg font-medium text-white">{title}</h2>
						{description ? (
							<p className="mt-1 text-sm text-white/55">{description}</p>
						) : null}
					</div>
					<button
						type="button"
						onClick={onClose}
						className="rounded-lg p-1.5 text-white/45 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d8b276]"
						aria-label="Close dialog"
					>
						<X className="h-5 w-5" />
					</button>
				</div>
				<div className="overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
				{footer ? (
					<div className="flex flex-col-reverse gap-2 border-t border-white/10 bg-[#171614] px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
						{footer}
					</div>
				) : null}
			</div>
		</div>,
		document.body,
	);
}
