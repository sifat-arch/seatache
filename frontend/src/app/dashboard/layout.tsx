"use client";

import { Building2, Menu } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useEffect, useState } from "react";
import { DashboardSidebar } from "@/components/layout/DashboardSidebar";
import { FullScreenLoader } from "@/components/ui/Spinner";
import { useAuth } from "@/context/AuthContext";
import { getDashboardPath } from "@/lib/constants";
import { getInitials } from "@/lib/format";
import type { Role } from "@/types";

type RequiredRole = Role | "ANY" | null;

function requiredRoleForPath(pathname: string): RequiredRole {
	if (pathname.startsWith("/dashboard/student")) return "STUDENT";
	if (pathname.startsWith("/dashboard/manager")) return "MANAGER";
	if (pathname.startsWith("/dashboard/admin")) return "ADMIN";
	if (pathname.startsWith("/dashboard/profile")) return "ANY";
	return null;
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
	const { user, loading } = useAuth();
	const router = useRouter();
	const pathname = usePathname();
	const [sidebarOpen, setSidebarOpen] = useState(false);

	useEffect(() => {
		if (loading) return;

		if (!user) {
			const intended = pathname && pathname !== "/dashboard" ? pathname : "";
			router.replace(
				intended ? `/login?redirect=${encodeURIComponent(intended)}` : "/login",
			);
			return;
		}

		if (pathname === "/dashboard") {
			router.replace(getDashboardPath(user.role));
			return;
		}

		const required = requiredRoleForPath(pathname);
		if (required && required !== "ANY" && required !== user.role) {
			router.replace("/unauthorized");
		}
	}, [user, loading, pathname, router]);

	if (loading) {
		return <FullScreenLoader label="Restoring your session…" />;
	}

	if (!user) {
		return <FullScreenLoader label="Redirecting to login…" />;
	}

	if (pathname === "/dashboard") {
		return <FullScreenLoader label="Opening your dashboard…" />;
	}

	const required = requiredRoleForPath(pathname);
	if (required && required !== "ANY" && required !== user.role) {
		return <FullScreenLoader label="Redirecting…" />;
	}

	return (
		<div className="dashboard-shell dashboard-theme min-h-screen bg-[#151412] text-white">
			<DashboardSidebar
				mobileOpen={sidebarOpen}
				onClose={() => setSidebarOpen(false)}
			/>
			<div className="dashboard-content lg:pl-72">
				<header className="print-hide sticky top-0 z-30 flex h-16 items-center justify-between border-b border-white/10 bg-[#11100f]/95 px-4 text-white backdrop-blur lg:hidden">
					<button
						type="button"
						onClick={() => setSidebarOpen(true)}
						className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-white transition hover:bg-white/10"
						aria-label="Open navigation"
					>
						<Menu className="h-5 w-5" />
					</button>
					<Link href="/" className="flex items-center gap-2">
						<span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#d8b276]/40 bg-[#d8b276]/10 text-[#e8c992]">
							<Building2 className="h-4 w-4" />
						</span>
					<span className="font-semibold tracking-wide text-white">
						SEAT<span className="text-[#d8b276]">LAGBE</span>
						</span>
					</Link>
					<Link
						href="/dashboard/profile"
						className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-[#d8b276]/15 text-xs font-bold text-[#e8c992]"
						aria-label="Profile"
					>
						{user.avatar ? (
							<img
								src={user.avatar}
								alt={user.name}
								className="h-full w-full object-cover"
							/>
						) : (
							getInitials(user.name)
						)}
					</Link>
				</header>
				<main className="dashboard-main px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
					<div className="dashboard-main-inner mx-auto w-full max-w-7xl">
						{children}
					</div>
				</main>
			</div>
		</div>
	);
}
