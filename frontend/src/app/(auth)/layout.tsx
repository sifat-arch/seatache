import { Building2, CheckCircle2, ShieldCheck, Wallet } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

const highlights = [
	{
		icon: Building2,
		title: "Verified hostels only",
		description:
			"Every listing is reviewed and approved by our admin team before it goes live.",
	},
	{
		icon: ShieldCheck,
		title: "No double bookings",
		description:
			"One seat, one approved application. Other pending applications are automatically released.",
	},
	{
		icon: Wallet,
		title: "Pay only after approval",
		description:
			"Apply for free. Pay securely through Stripe once the manager approves your seat.",
	},
];

export default function AuthLayout({ children }: { children: ReactNode }) {
	return (
		<div className="auth-theme grid min-h-screen bg-[#151412] text-white lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
			<div className="relative hidden overflow-hidden bg-[#11100f] p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-14">
				<div className="pointer-events-none absolute inset-0 bg-[url('https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=1800&q=85')] bg-cover bg-center opacity-35" aria-hidden="true" />
				<div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#11100f]/85 via-[#11100f]/75 to-[#11100f]/95" aria-hidden="true" />
				<div
					className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_15%_15%,rgba(22,131,100,0.5),transparent_45%),radial-gradient(circle_at_90%_80%,rgba(56,189,248,0.18),transparent_45%)]"
					aria-hidden="true"
				/>
				<div className="relative">
					<Link href="/" className="inline-flex items-center gap-2.5">
					<span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#d8b276]/45 bg-[#d8b276]/10 text-[#e8c992]">
							<Building2 className="h-5 w-5" aria-hidden="true" />
						</span>
					<span className="text-xl font-semibold tracking-[0.1em]">
						SEAT<span className="text-[#d8b276]">LAGBE</span>
						</span>
					</Link>

					<div className="mt-16 max-w-md">
					<h1 className="font-serif text-4xl font-medium leading-tight tracking-tight xl:text-5xl">
							Your next hostel seat is closer than you think.
						</h1>
						<p className="mt-4 text-base leading-relaxed text-ink-300">
							Search verified hostels, apply for the exact seat you want, and
							confirm it with a secure online payment.
						</p>
					</div>

					<div className="mt-12 space-y-5">
						{highlights.map((item) => {
							const Icon = item.icon;
							return (
								<div key={item.title} className="flex gap-4">
						<span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#d8b276]/20 bg-[#d8b276]/10 text-[#e8c992]">
										<Icon className="h-5 w-5" />
									</span>
									<div>
										<p className="text-sm font-semibold text-white">
											{item.title}
										</p>
										<p className="mt-1 text-sm leading-relaxed text-ink-400">
											{item.description}
										</p>
									</div>
								</div>
							);
						})}
					</div>
				</div>

				<div className="relative flex items-center gap-2 text-xs text-ink-400">
					<CheckCircle2 className="h-3.5 w-3.5 text-brand-300" />
					Trusted by students and hostel managers across Bangladesh
				</div>
			</div>

			<div className="flex flex-col bg-[#151412] text-white">
				<div className="flex items-center justify-between px-5 py-5 sm:px-8">
					<Link href="/" className="inline-flex items-center gap-2.5 lg:hidden">
						<span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#d8b276]/40 bg-[#d8b276]/10 text-[#e8c992]">
							<Building2 className="h-5 w-5" aria-hidden="true" />
						</span>
						<span className="text-lg font-semibold tracking-[0.1em] text-white">
							SEAT<span className="text-[#d8b276]">LAGBE</span>
						</span>
					</Link>
					<Link
						href="/"
						className="ml-auto text-sm font-medium text-white/55 transition hover:text-[#e8c992]"
					>
						← Back to home
					</Link>
				</div>
				<div className="flex flex-1 items-center justify-center px-5 pb-12 pt-4 sm:px-8">
					<div className="w-full max-w-md">{children}</div>
				</div>
			</div>
		</div>
	);
}
