"use client";

import { AlertTriangle, HelpCircle } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";

export function ConfirmModal({
	open,
	onClose,
	onConfirm,
	title,
	description,
	confirmLabel = "Confirm",
	cancelLabel = "Cancel",
	loading = false,
	tone = "danger",
}: {
	open: boolean;
	onClose: () => void;
	onConfirm: () => void | Promise<void>;
	title: string;
	description: ReactNode;
	confirmLabel?: string;
	cancelLabel?: string;
	loading?: boolean;
	tone?: "danger" | "primary" | "success";
}) {
	const iconWrapper =
		tone === "danger"
			? "bg-rose-50 text-rose-600"
			: tone === "success"
				? "bg-emerald-50 text-emerald-600"
				: "bg-brand-50 text-brand-700";

	return (
		<Modal
			open={open}
			onClose={() => {
				if (!loading) onClose();
			}}
			title={title}
			size="sm"
			closeOnBackdrop={!loading}
			footer={
				<>
					<Button variant="outline" onClick={onClose} disabled={loading}>
						{cancelLabel}
					</Button>
					<Button
						variant={tone === "danger" ? "danger" : tone === "success" ? "success" : "primary"}
						loading={loading}
						onClick={() => void onConfirm()}
					>
						{confirmLabel}
					</Button>
				</>
			}
		>
			<div className="flex gap-4">
				<div
					className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${iconWrapper}`}
				>
					{tone === "danger" ? (
						<AlertTriangle className="h-5 w-5" />
					) : (
						<HelpCircle className="h-5 w-5" />
					)}
				</div>
				<div className="text-sm leading-relaxed text-ink-600">{description}</div>
			</div>
		</Modal>
	);
}
