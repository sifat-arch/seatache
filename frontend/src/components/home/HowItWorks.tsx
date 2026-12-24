import {
	BookOpen,
	MapPin,
	Search,
	ShieldCheck,
	Wallet,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

export function HowItWorks() {
	const steps: {
		number: string;
		title: string;
		description: string;
		icon: ReactNode;
	}[] = [
		{
			number: "01",
			title: "Browse verified hostels",
			description:
				"Search by city or area and see real seat availability room by room — no more phone calls or Facebook posts.",
			icon: <Search className="h-5 w-5" />,
		},
		{
			number: "02",
			title: "Apply for a specific seat",
			description:
				"Pick an available seat, choose your move-in date and duration, and send a short note to the manager.",
			icon: <BookOpen className="h-5 w-5" />,
		},
		{
			number: "03",
			title: "Get approved",
			description:
				"The manager reviews your application. Once approved, the seat is reserved for you for 24 hours.",
			icon: <ShieldCheck className="h-5 w-5" />,
		},
		{
			number: "04",
			title: "Pay securely & move in",
			description:
				"Complete payment through Stripe Checkout. Your seat is confirmed only after the server verifies payment.",
			icon: <Wallet className="h-5 w-5" />,
		},
	];

	return (
		<section id="how-it-works" className="bg-[#1b1916] py-16 text-white sm:py-20">
			<div className="container-page">
				<div className="mx-auto max-w-2xl text-center">
					<p className="eyebrow">How SeatLagbe works</p>
					<h2 className="mt-2 font-serif text-3xl font-medium tracking-tight text-white sm:text-4xl">
						From searching to moving in, in four clear steps
					</h2>
					<p className="mt-3 text-sm leading-relaxed text-white/60 sm:text-base">
						No double bookings and no guesswork. Every seat is tied to one
						approved application and one verified payment.
					</p>
				</div>
				<div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
					{steps.map((step) => (
						<div
							key={step.number}
							className="relative rounded-2xl border border-white/10 bg-white/[0.035] p-6"
						>
							<div className="flex items-center justify-between">
								<span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#d8b276]/15 text-[#e8c992]">
									{step.icon}
								</span>
							<span className="text-2xl font-black text-white/15">
									{step.number}
								</span>
							</div>
							<h3 className="mt-4 text-base font-semibold text-white">
								{step.title}
							</h3>
							<p className="mt-1.5 text-sm leading-relaxed text-white/60">
								{step.description}
							</p>
						</div>
					))}
				</div>
				<div className="mt-8 flex items-center justify-center">
					<Link
						href="/hostels"
						className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-800"
					>
						<MapPin className="h-4 w-4" />
						Start browsing hostels
					</Link>
				</div>
			</div>
		</section>
	);
}
