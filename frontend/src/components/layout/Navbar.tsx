"use client";

import {
	Building2,
	ChevronDown,
	LayoutDashboard,
	LogIn,
	LogOut,
	Menu,
	UserPlus,
	X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button, ButtonLink } from "@/components/ui/Button";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/cn";
import { getDashboardPath } from "@/lib/constants";
import { getInitials } from "@/lib/format";

const publicLinks = [
	{ href: "/", label: "Home" },
	{ href: "/hostels", label: "Find a hostel" },
	{ href: "/#how-it-works", label: "How it works" },
	{ href: "/#destinations", label: "Cities" },
	{ href: "/#standards", label: "Standards" },
	{ href: "/#amenities", label: "Amenities" },
	{ href: "/#choose-well", label: "Choose well" },
	{ href: "/#safety", label: "Safety" },
	{ href: "/#partners", label: "For owners" },
];

const primaryLinks = publicLinks.slice(0, 3);
const exploreLinks = publicLinks.slice(3);

export function Navbar() {
	const { user, logout } = useAuth();
	const pathname = usePathname();
	const router = useRouter();
	const [mobileOpen, setMobileOpen] = useState(false);

	useEffect(() => {
		setMobileOpen(false);
	}, [pathname]);

	const isActive = (href: string) => {
		if (href === "/") return pathname === "/";
		if (href.startsWith("/#")) return false;
		return pathname === href || pathname.startsWith(`${href}/`);
	};

	const loginHref =
		pathname &&
		pathname !== "/" &&
		!pathname.startsWith("/login") &&
		!pathname.startsWith("/register")
			? `/login?redirect=${encodeURIComponent(pathname)}`
			: "/login";

	const registerHref =
		pathname &&
		pathname !== "/" &&
		!pathname.startsWith("/login") &&
		!pathname.startsWith("/register")
			? `/register?redirect=${encodeURIComponent(pathname)}`
			: "/register";

	const handleLogout = () => {
		logout();
		setMobileOpen(false);
		toast.success("You have been signed out.");
		router.replace("/");
	};

	return (
		<header className="sticky top-0 z-40 border-b border-white/10 bg-[#11100f]/95 text-white shadow-lg shadow-black/10 backdrop-blur-md">
			<div className="container-page flex h-16 items-center justify-between gap-4">
				<Link href="/" className="flex items-center gap-2.5">
					<span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#d8b276]/50 bg-[#d8b276]/10 text-[#e8c992] shadow-sm">
						<Building2 className="h-5 w-5" aria-hidden="true" />
					</span>
					<span className="text-lg font-semibold tracking-[0.12em] text-white">
						SEAT<span className="text-[#d8b276]">LAGBE</span>
					</span>
				</Link>

				<nav className="hidden items-center gap-1 xl:flex">
					{primaryLinks.map((link) => (
						<Link
							key={link.href}
							href={link.href}
							className={cn(
								"whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors",
								isActive(link.href)
									? "bg-white/10 text-[#e8c992]"
									: "text-white/70 hover:bg-white/10 hover:text-white",
							)}
						>
							{link.label}
						</Link>
					))}
					<details className="group relative">
						<summary className="flex cursor-pointer list-none items-center gap-1 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-white/70 transition-colors hover:bg-white/10 hover:text-white [&::-webkit-details-marker]:hidden">
							Explore
							<ChevronDown className="h-3.5 w-3.5 transition-transform group-open:rotate-180" />
						</summary>
						<div className="absolute left-0 top-full z-50 mt-2 min-w-48 rounded-xl border border-white/10 bg-[#1c1a17] p-1.5 shadow-2xl shadow-black/40">
							{exploreLinks.map((link) => (
								<Link
									key={link.href}
									href={link.href}
									onClick={(event) => event.currentTarget.closest("details")?.removeAttribute("open")}
									className="block whitespace-nowrap rounded-lg px-3 py-2 text-sm text-white/75 transition hover:bg-white/10 hover:text-[#e8c992]"
								>
									{link.label}
								</Link>
							))}
						</div>
					</details>
				</nav>

				<div className="hidden items-center gap-2 xl:flex">
					{user ? (
						<>
							<ButtonLink
								href={getDashboardPath(user.role)}
								variant="primary"
								size="sm"
							>
								<LayoutDashboard className="h-4 w-4" />
								Dashboard
							</ButtonLink>
							<Link
								href="/dashboard/profile"
								className="flex items-center gap-2 rounded-full py-1 pl-1 pr-3 text-sm font-medium text-white/80 transition hover:bg-white/10"
								title="Your profile"
							>
								<span className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-brand-100 text-xs font-bold text-brand-800">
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
								<span className="max-w-28 truncate">{user.name.split(" ")[0]}</span>
							</Link>
							<Button
								variant="ghost"
								size="icon"
								onClick={handleLogout}
								aria-label="Sign out"
								title="Sign out"
								className="text-white/60 hover:text-rose-300"
							>
								<LogOut className="h-4 w-4" />
							</Button>
						</>
					) : (
						<>
							<ButtonLink href={loginHref} variant="ghost" size="sm">
								<LogIn className="h-4 w-4" />
								Log in
							</ButtonLink>
							<ButtonLink href={registerHref} variant="primary" size="sm">
								<UserPlus className="h-4 w-4" />
								Sign up
							</ButtonLink>
						</>
					)}
				</div>

				<button
					type="button"
					onClick={() => setMobileOpen((value) => !value)}
					className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-white transition hover:bg-white/10 xl:hidden"
					aria-label={mobileOpen ? "Close menu" : "Open menu"}
					aria-expanded={mobileOpen}
				>
					{mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
				</button>
			</div>

			{mobileOpen ? (
				<div className="border-t border-white/10 bg-[#11100f] px-4 pb-5 pt-3 shadow-lg xl:hidden">
					<nav className="flex flex-col gap-1">
						{publicLinks.map((link) => (
							<Link
								key={link.href}
								href={link.href}
								onClick={() => setMobileOpen(false)}
								className={cn(
									"rounded-xl px-3.5 py-2.5 text-sm font-medium transition",
									isActive(link.href)
										? "bg-white/10 text-[#e8c992]"
										: "text-white/75 hover:bg-white/10",
								)}
							>
								{link.label}
							</Link>
						))}
					</nav>
					<div className="mt-4 space-y-2 border-t border-ink-100 pt-4">
						{user ? (
							<>
								<div className="flex items-center gap-3 px-1 pb-2">
									<span className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-brand-100 text-xs font-bold text-brand-800">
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
									<div className="min-w-0">
										<p className="truncate text-sm font-semibold text-ink-900">
											{user.name}
										</p>
										<p className="truncate text-xs text-ink-500">{user.email}</p>
									</div>
								</div>
								<ButtonLink
									href={getDashboardPath(user.role)}
									variant="primary"
									className="w-full"
								>
									<LayoutDashboard className="h-4 w-4" />
									Go to dashboard
								</ButtonLink>
								<ButtonLink
									href="/dashboard/profile"
									variant="outline"
									className="w-full"
								>
									Profile
								</ButtonLink>
								<Button
									variant="ghost"
									className="w-full text-rose-600 hover:bg-rose-50"
									onClick={handleLogout}
								>
									<LogOut className="h-4 w-4" />
									Sign out
								</Button>
							</>
						) : (
							<>
								<ButtonLink href={loginHref} variant="outline" className="w-full">
									<LogIn className="h-4 w-4" />
									Log in
								</ButtonLink>
								<ButtonLink href={registerHref} variant="primary" className="w-full">
									<UserPlus className="h-4 w-4" />
									Create an account
								</ButtonLink>
							</>
						)}
					</div>
				</div>
			) : null}
		</header>
	);
}
