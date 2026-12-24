import { Building2, Mail, MapPin } from "lucide-react";
import Link from "next/link";

export function Footer() {
	const year = new Date().getFullYear();
	return (
		<footer className="border-t border-white/10 bg-[#11100f] text-white">
			<div className="container-page grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-4">
				<div className="sm:col-span-2 lg:col-span-1">
					<Link href="/" className="inline-flex items-center gap-2.5">
						<span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#d8b276]/50 bg-[#d8b276]/10 text-[#e8c992]">
							<Building2 className="h-5 w-5" aria-hidden="true" />
						</span>
						<span className="text-lg font-semibold tracking-[0.12em] text-white">
							SEAT<span className="text-[#d8b276]">LAGBE</span>
						</span>
					</Link>
					<p className="mt-3 max-w-xs text-sm leading-relaxed text-white/55">
						The simplest way for students to find a verified hostel seat and for
						managers to fill every room without double bookings.
					</p>
				</div>

				<div>
					<h3 className="text-sm font-semibold text-white">Explore</h3>
					<ul className="mt-3 space-y-2 text-sm text-ink-500">
						<li>
							<Link href="/" className="hover:text-brand-700">
								Home
							</Link>
						</li>
						<li>
							<Link href="/hostels" className="hover:text-brand-700">
								Find a hostel
							</Link>
						</li>
						<li>
							<Link href="/#how-it-works" className="hover:text-brand-700">
								How it works
							</Link>
						</li>
					</ul>
				</div>

				<div>
					<h3 className="text-sm font-semibold text-white">Account</h3>
					<ul className="mt-3 space-y-2 text-sm text-ink-500">
						<li>
							<Link href="/login" className="hover:text-brand-700">
								Log in
							</Link>
						</li>
						<li>
							<Link href="/register" className="hover:text-brand-700">
								Create an account
							</Link>
						</li>
						<li>
							<Link href="/dashboard" className="hover:text-brand-700">
								My dashboard
							</Link>
						</li>
					</ul>
				</div>

				<div>
					<h3 className="text-sm font-semibold text-white">Contact</h3>
					<ul className="mt-3 space-y-2 text-sm text-ink-500">
						<li className="flex items-start gap-2">
							<Mail className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
							<span>hello@nestseat.com</span>
						</li>
						<li className="flex items-start gap-2">
							<MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
							<span>Dhaka, Bangladesh</span>
						</li>
					</ul>
				</div>
			</div>
			<div className="border-t border-white/10">
				<div className="container-page flex flex-col items-center justify-between gap-2 py-5 text-xs text-ink-400 sm:flex-row">
					<p>© {year} SeatLagbe. All rights reserved.</p>
					<p>Verified hostels · Real-time seat availability · Secure payments</p>
				</div>
			</div>
		</footer>
	);
}
