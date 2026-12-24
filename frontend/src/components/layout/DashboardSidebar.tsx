"use client";

import {
	Building2,
	CalendarCheck,
	ClipboardList,
	CreditCard,
	LayoutDashboard,
	type LucideIcon,
	LogOut,
	Search,
	UserRound,
	Users,
	X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/cn";
import { getRoleLabel } from "@/lib/constants";
import { getInitials } from "@/lib/format";
import type { Role } from "@/types";

interface NavItem {
	href: string;
	label: string;
	icon: LucideIcon;
	exact?: boolean;
}

const NAV_ITEMS: Record<Role, NavItem[]> = {
	STUDENT: [
		{ href: "/dashboard/student", label: "Overview", icon: LayoutDashboard, exact: true },
		{ href: "/dashboard/student/bookings", label: "My bookings", icon: CalendarCheck },
		{ href: "/hostels", label: "Browse hostels", icon: Search },
		{ href: "/dashboard/profile", label: "Profile", icon: UserRound },
	],
	MANAGER: [
		{ href: "/dashboard/manager", label: "Overview", icon: LayoutDashboard, exact: true },
		{ href: "/dashboard/manager/hostels", label: "My hostels", icon: Building2 },
		{ href: "/dashboard/manager/bookings", label: "Applications", icon: ClipboardList },
		{ href: "/dashboard/manager/payments", label: "Payments", icon: CreditCard },
		{ href: "/dashboard/profile", label: "Profile", icon: UserRound },
	],
	ADMIN: [
		{ href: "/dashboard/admin", label: "Overview", icon: LayoutDashboard, exact: true },
		{ href: "/dashboard/admin/users", label: "Users", icon: Users },
		{ href: "/dashboard/admin/hostels", label: "Hostels", icon: Building2 },
		{ href: "/dashboard/admin/bookings", label: "Bookings", icon: ClipboardList },
		{ href: "/dashboard/admin/payments", label: "Payments", icon: CreditCard },
		{ href: "/dashboard/profile", label: "Profile", icon: UserRound },
	],
};

export function DashboardSidebar({
	mobileOpen,
	onClose,
}: {
	mobileOpen: boolean;
	onClose: () => void;
}) {
	const { user, logout } = useAuth();
	const pathname = usePathname();
	const router = useRouter();

	if (!user) return null;

	const items = NAV_ITEMS[user.role] ?? [];

	const isActive = (item: NavItem) => {
		if (item.exact) return pathname === item.href;
		if (item.href === "/hostels") {
			return pathname === "/hostels" || pathname.startsWith("/hostels/");
		}
		return pathname === item.href || pathname.startsWith(`${item.href}/`);
	};

	const handleLogout = () => {
		logout();
		onClose();
		toast.success("You have been signed out.");
		router.replace("/");
	};

	return (
		<>
			{mobileOpen ? (
				<button
					type="button"
					aria-label="Close navigation"
					className="fixed inset-0 z-40 bg-ink-950/50 backdrop-blur-sm lg:hidden"
					onClick={onClose}
				/>
			) : null}

			<aside
				className={cn(
					"print-hide fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-white/10 bg-[#11100f] text-white transition-transform duration-200 ease-out lg:translate-x-0",
					mobileOpen ? "translate-x-0" : "-translate-x-full",
				)}
			>
				<div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
					<Link href="/" className="flex items-center gap-2.5" onClick={onClose}>
						<span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#d8b276]/40 bg-[#d8b276]/10 text-[#e8c992]">
							<Building2 className="h-5 w-5" aria-hidden="true" />
						</span>
						<span className="text-lg font-semibold tracking-[0.1em]">
							SEAT<span className="text-[#d8b276]">LAGBE</span>
						</span>
					</Link>
					<button
						type="button"
						onClick={onClose}
						className="rounded-lg p-1.5 text-ink-300 hover:bg-white/10 hover:text-white lg:hidden"
						aria-label="Close navigation"
					>
						<X className="h-5 w-5" />
					</button>
				</div>

				<div className="px-5 pt-5">
					<span className="inline-flex items-center rounded-full bg-[#d8b276]/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#e8c992] ring-1 ring-inset ring-[#d8b276]/25">
						{getRoleLabel(user.role)} workspace
					</span>
				</div>

				<nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
					{items.map((item) => {
						const Icon = item.icon;
						const active = isActive(item);
						return (
							<Link
								key={item.href}
								href={item.href}
								onClick={onClose}
								className={cn(
									"flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition",
									active
										? "bg-[#d8b276]/10 text-[#e8c992] ring-1 ring-inset ring-[#d8b276]/25"
										: "text-ink-300 hover:bg-white/5 hover:text-white",
								)}
							>
								<Icon className="h-4.5 w-4.5 h-[18px] w-[18px]" aria-hidden="true" />
								{item.label}
							</Link>
						);
					})}
				</nav>

				<div className="border-t border-white/10 p-4">
					<div className="flex items-center gap-3 rounded-xl bg-white/5 p-3">
					<span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#d8b276]/15 text-xs font-bold text-[#e8c992]">
							{user.avatar ? (
								<img
									src={user.avatar}
									alt={user.name}
									className="h-full w-full object-cover"
								/>
							) : (
								getInitials(user.name)
							)}
						</span>
						<div className="min-w-0 flex-1">
							<p className="truncate text-sm font-semibold text-white">
								{user.name}
							</p>
							<p className="truncate text-xs text-ink-400">{user.email}</p>
						</div>
						<button
							type="button"
							onClick={handleLogout}
							title="Sign out"
							aria-label="Sign out"
							className="rounded-lg p-1.5 text-ink-400 transition hover:bg-white/10 hover:text-rose-300"
						>
							<LogOut className="h-4 w-4" />
						</button>
					</div>
				</div>
			</aside>
		</>
	);
}
