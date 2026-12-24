import type { ReactNode } from "react";
import {
	getApprovalStatusLabel,
	getGenderLabel,
	getRoleLabel,
} from "@/lib/constants";
import { cn } from "@/lib/cn";
import type { ApprovalStatus, GenderType, Role } from "@/types";

export type BadgeTone =
	| "amber"
	| "blue"
	| "green"
	| "red"
	| "gray"
	| "purple"
	| "teal"
	| "slate";

const toneClasses: Record<BadgeTone, string> = {
	amber: "bg-amber-50 text-amber-800 ring-amber-200",
	blue: "bg-sky-50 text-sky-800 ring-sky-200",
	green: "bg-emerald-50 text-emerald-800 ring-emerald-200",
	red: "bg-rose-50 text-rose-700 ring-rose-200",
	gray: "bg-slate-100 text-slate-700 ring-slate-200",
	purple: "bg-violet-50 text-violet-700 ring-violet-200",
	teal: "bg-brand-50 text-brand-800 ring-brand-200",
	slate: "bg-ink-100 text-ink-700 ring-ink-200",
};

const dotClasses: Record<BadgeTone, string> = {
	amber: "bg-amber-500",
	blue: "bg-sky-500",
	green: "bg-emerald-500",
	red: "bg-rose-500",
	gray: "bg-slate-400",
	purple: "bg-violet-500",
	teal: "bg-brand-500",
	slate: "bg-ink-400",
};

export function Badge({
	tone = "gray",
	className,
	children,
	dot = false,
}: {
	tone?: BadgeTone;
	className?: string;
	children: ReactNode;
	dot?: boolean;
}) {
	return (
		<span
			className={cn(
				"inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide ring-1 ring-inset",
				toneClasses[tone],
				className,
			)}
		>
			{dot ? (
				<span
					className={cn("h-1.5 w-1.5 rounded-full", dotClasses[tone])}
					aria-hidden="true"
				/>
			) : null}
			{children}
		</span>
	);
}

const roleTones: Record<Role, BadgeTone> = {
	STUDENT: "teal",
	MANAGER: "blue",
	ADMIN: "purple",
};

export function RoleBadge({ role, className }: { role: Role; className?: string }) {
	return (
		<Badge tone={roleTones[role] ?? "gray"} className={className}>
			{getRoleLabel(role)}
		</Badge>
	);
}

const approvalTones: Record<ApprovalStatus, BadgeTone> = {
	PENDING: "amber",
	APPROVED: "green",
	REJECTED: "red",
};

export function ApprovalBadge({
	status,
	className,
}: {
	status: ApprovalStatus;
	className?: string;
}) {
	return (
		<Badge tone={approvalTones[status] ?? "gray"} className={className}>
			{getApprovalStatusLabel(status)}
		</Badge>
	);
}

const genderTones: Record<GenderType, BadgeTone> = {
	MALE: "blue",
	FEMALE: "purple",
	COED: "teal",
};

export function GenderBadge({
	gender,
	className,
}: {
	gender: GenderType;
	className?: string;
}) {
	return (
		<Badge tone={genderTones[gender] ?? "gray"} className={className}>
			{getGenderLabel(gender)}
		</Badge>
	);
}
