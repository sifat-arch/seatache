import {
	CheckCircle2,
	Clock,
	CreditCard,
	Search,
} from "lucide-react";
import { FeaturedHostels } from "@/components/home/FeaturedHostels";
import { HeroCarouselBackground } from "@/components/home/HeroCarouselBackground";
import { HeroLocationPills, HeroSearch } from "@/components/home/HeroSearch";
import { HomeSupplementalSections } from "@/components/home/HomeSupplementalSections";
import { HowItWorks } from "@/components/home/HowItWorks";
import { StatsStrip } from "@/components/home/StatsStrip";
import { ButtonLink } from "@/components/ui/Button";

const trustPoints = [
	"Free to apply",
	"No double bookings",
	"Secure Stripe payments",
];

export default function HomePage() {
	return (
		<>
			<section className="relative isolate min-h-[680px] overflow-hidden bg-[#11100f] text-white sm:min-h-[720px]">
				<HeroCarouselBackground />
				<div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#100e0c]/95 via-[#100e0c]/75 to-[#100e0c]/20" aria-hidden="true" />
				<div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#100e0c]/90 via-transparent to-[#100e0c]/25" aria-hidden="true" />
				<div
					className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_10%,rgba(22,131,100,0.45),transparent_45%),radial-gradient(circle_at_85%_20%,rgba(56,189,248,0.18),transparent_40%)]"
					aria-hidden="true"
				/>
				<div className="container-page relative flex min-h-[680px] flex-col justify-center py-20 sm:min-h-[720px] sm:py-24">
					<div className="max-w-3xl">
						<span className="inline-flex items-center gap-2 rounded-full border border-[#d8b276]/40 bg-black/25 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#e8c992]">
							<CheckCircle2 className="h-3.5 w-3.5" />
							Verified student hostels
						</span>
						<h1 className="mt-5 max-w-3xl font-serif text-4xl font-medium leading-[1.08] tracking-[-0.035em] sm:text-6xl lg:text-7xl">
							A better place to <span className="text-[#d8b276]">begin.</span>{" "}
							<span className="block">Find your seat in the city.</span>
						</h1>
						<p className="mt-5 max-w-2xl text-base leading-relaxed text-ink-200 sm:text-lg">
							Discover thoughtfully selected student hostels with live seat availability. Apply for the exact
							seat you want, and pay securely once the manager approves. No more
							phone tag, no more double bookings.
						</p>

						<HeroSearch />
						<HeroLocationPills />

						<div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-white/75">
							{trustPoints.map((point) => (
								<span key={point} className="inline-flex items-center gap-1.5">
									<CheckCircle2 className="h-4 w-4 text-[#d8b276]" />
									{point}
								</span>
							))}
						</div>
					</div>

					<div className="mt-12 grid gap-4 sm:grid-cols-3 lg:hidden">
						<div className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur">
							<div className="flex items-center gap-3">
								<span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500/25 text-brand-200">
									<Search className="h-4 w-4" />
								</span>
								<p className="text-sm font-semibold">Live seat availability</p>
							</div>
							<p className="mt-2 text-xs leading-relaxed text-ink-300">
								See exactly which seats are available, reserved or occupied before
								you apply.
							</p>
						</div>
						<div className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur">
							<div className="flex items-center gap-3">
								<span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/25 text-sky-200">
									<Clock className="h-4 w-4" />
								</span>
								<p className="text-sm font-semibold">Approval in minutes</p>
							</div>
							<p className="mt-2 text-xs leading-relaxed text-ink-300">
								Managers approve or reject with a reason. Approved seats are held
								for 24 hours.
							</p>
						</div>
						<div className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur">
							<div className="flex items-center gap-3">
								<span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/25 text-violet-200">
									<CreditCard className="h-4 w-4" />
								</span>
								<p className="text-sm font-semibold">Secure online payment</p>
							</div>
							<p className="mt-2 text-xs leading-relaxed text-ink-300">
								Pay via Stripe Checkout. Your seat is confirmed by our server as
								soon as payment succeeds.
							</p>
						</div>
					</div>
				</div>
			</section>

			<FeaturedHostels />
			<StatsStrip />
			<HomeSupplementalSections />
			<HowItWorks />

			<section id="partners" className="scroll-mt-20 bg-[#201e1a] py-14 text-white sm:py-16">
				<div className="container-page flex flex-col items-center justify-between gap-6 text-center lg:flex-row lg:text-left">
					<div>
						<p className="eyebrow !text-[#d8b276]">For hostel owners</p>
						<h2 className="mt-2 font-serif text-3xl font-medium tracking-tight sm:text-4xl">
							Own a student hostel?
						</h2>
						<p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-300 sm:text-base">
							List your rooms, manage applications and collect payments in one
							place. New listings are reviewed by our admin team before going
							live.
						</p>
					</div>
					<div className="flex flex-wrap items-center justify-center gap-3">
						<ButtonLink href="/register" size="lg" className="bg-brand-500 hover:bg-brand-400">
							Create a manager account
						</ButtonLink>
						<ButtonLink
							href="/hostels"
							variant="outline"
							size="lg"
							className="!border-white/20 !bg-transparent !text-white hover:!bg-white/10"
						>
							Browse hostels
						</ButtonLink>
					</div>
				</div>
			</section>
		</>
	);
}
