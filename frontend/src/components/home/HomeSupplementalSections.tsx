import {
	ArrowRight,
	BadgeCheck,
	BedDouble,
	MapPin,
	ShieldCheck,
	WalletCards,
} from "lucide-react";
import Link from "next/link";
import { AMENITY_OPTIONS, CITY_OPTIONS } from "@/lib/constants";

const standards = [
	{
		icon: BadgeCheck,
		title: "Reviewed before listing",
		text: "Hostels are reviewed by the SeatLagbe team before they become available to browse.",
	},
	{
		icon: BedDouble,
		title: "Choose an exact seat",
		text: "Check room-level seat availability and apply for the one that suits you.",
	},
	{
		icon: WalletCards,
		title: "Know the costs upfront",
		text: "See monthly rent and the admission fee before you send an application.",
	},
];

const safetySteps = [
	{ number: "01", title: "Apply for free", text: "Choose an available seat and send your application to its manager." },
	{ number: "02", title: "Wait for approval", text: "The manager reviews the request before any payment is due." },
	{ number: "03", title: "Pay securely", text: "After approval, complete payment through Stripe within the 24-hour window." },
];

const cityImages = [
	"https://images.unsplash.com/photo-1519501025264-65ba15a82390?auto=format&fit=crop&w=800&q=85",
	"https://images.unsplash.com/photo-1511818966892-d7d671e672a2?auto=format&fit=crop&w=800&q=85",
	"https://images.unsplash.com/photo-1518005020951-eccb494ad742?auto=format&fit=crop&w=800&q=85",
	"https://images.unsplash.com/photo-1519608487953-e999c86e7455?auto=format&fit=crop&w=800&q=85",
];

const considerations = [
	{ icon: MapPin, title: "Check the location", text: "Compare areas and choose a commute that works for your campus and daily routine." },
	{ icon: BedDouble, title: "Review the exact room", text: "Check room type, facilities and which individual seats are currently available." },
	{ icon: WalletCards, title: "Compare the full cost", text: "Review monthly rent and the one-time admission fee before applying." },
];

export function HomeSupplementalSections() {
	return (
		<>
			<section id="destinations" className="scroll-mt-20 border-y border-white/10 bg-[#1b1916] py-16 text-white sm:py-20">
				<div className="container-page">
					<p className="eyebrow !text-[#d8b276]">Find your city</p>
					<div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
						<h2 className="font-serif text-3xl font-medium sm:text-4xl">A good place to start looking</h2>
						<p className="max-w-lg text-sm leading-relaxed text-white/55">Explore verified student stays in popular cities across Bangladesh.</p>
					</div>
					<div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
						{CITY_OPTIONS.slice(0, 4).map((city, index) => (
							<Link
								key={city}
								href={`/hostels?city=${encodeURIComponent(city)}`}
								className="group relative flex min-h-48 flex-col justify-end overflow-hidden rounded-xl border border-white/10 bg-cover bg-center p-5 transition hover:-translate-y-1 hover:border-[#d8b276]/50"
								style={{ backgroundImage: `linear-gradient(0deg,rgba(14,13,12,.94),rgba(14,13,12,.18)),url('${cityImages[index]}')` }}
							>
								<span className="mb-1 inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#e8c992]"><MapPin className="h-3 w-3" /> Explore</span>
								<span className="flex items-center justify-between gap-3"><span className="font-serif text-2xl text-white">{city}</span><ArrowRight className="h-4 w-4 text-[#e8c992] transition group-hover:translate-x-1" /></span>
							</Link>
						))}
					</div>
				</div>
			</section>

			<section id="standards" className="scroll-mt-20 bg-[#151412] py-16 text-white sm:py-20">
				<div className="container-page">
					<div className="mx-auto max-w-2xl text-center">
						<p className="eyebrow !text-[#d8b276]">The SeatLagbe standard</p>
						<h2 className="mt-2 font-serif text-3xl font-medium sm:text-4xl">More clarity at every step</h2>
						<p className="mt-3 text-sm leading-relaxed text-white/55 sm:text-base">Useful details and a clear process help you make a confident choice.</p>
					</div>
					<div className="mt-10 grid gap-7 border-y border-white/10 py-7 md:grid-cols-3 md:gap-0">
						{standards.map((item) => {
							const Icon = item.icon;
							return (
								<article key={item.title} className="px-2 md:border-r md:border-white/10 md:px-7 md:last:border-r-0">
									<div className="flex items-center justify-between"><span className="font-serif text-4xl text-[#d8b276]">0{standards.indexOf(item) + 1}</span><Icon className="h-5 w-5 text-[#d8b276]" /></div>
									<h3 className="mt-5 text-base font-semibold text-white">{item.title}</h3>
									<p className="mt-2 max-w-sm text-sm leading-relaxed text-white/55">{item.text}</p>
								</article>
							);
						})}
					</div>
				</div>
			</section>

			<section id="amenities" className="scroll-mt-20 border-y border-white/10 bg-[#151412] py-16 text-white sm:py-20">
				<div className="container-page grid gap-8 lg:grid-cols-[0.85fr_1.15fr] lg:items-center">
					<div>
						<p className="eyebrow !text-[#d8b276]">Everyday essentials</p>
						<h2 className="mt-2 font-serif text-3xl font-medium sm:text-4xl">Find the facilities that fit your routine</h2>
						<p className="mt-3 max-w-lg text-sm leading-relaxed text-white/55 sm:text-base">Compare useful amenities across listings, from WiFi and meals to study spaces and security.</p>
						<Link href="/hostels" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#e8c992] transition hover:text-white">
							Browse hostels <ArrowRight className="h-4 w-4" />
						</Link>
					</div>
					<div className="rounded-2xl border border-white/10 bg-[#201e1a] p-4 sm:p-6">
						<div className="mb-4 flex items-center justify-between border-b border-white/10 pb-4"><span className="text-xs uppercase tracking-[0.18em] text-white/45">On the checklist</span><span className="font-serif text-2xl text-[#d8b276]">{AMENITY_OPTIONS.length}<span className="text-sm">+</span></span></div>
						<div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
						{AMENITY_OPTIONS.map((amenity) => (
							<div key={amenity} className="flex items-center gap-2 text-sm text-white/75">
								<ShieldCheck className="h-4 w-4 shrink-0 text-[#d8b276]" />{amenity}
							</div>
						))}
						</div>
					</div>
				</div>
			</section>

			<section id="choose-well" className="scroll-mt-20 bg-[#201e1a] py-16 text-white sm:py-20">
				<div className="container-page grid gap-8 lg:grid-cols-[0.8fr_1.2fr]">
					<div><p className="eyebrow !text-[#d8b276]">A useful checklist</p><h2 className="mt-2 font-serif text-3xl font-medium sm:text-4xl">A little detail makes choosing easier</h2><p className="mt-3 text-sm leading-relaxed text-white/55">Use these three quick checks to compare your options.</p></div>
					<div className="divide-y divide-white/10 border-y border-white/10">
						{considerations.map((item, index) => { const Icon = item.icon; return <article key={item.title} className="flex gap-4 py-4"><span className="w-8 shrink-0 font-serif text-xl text-[#d8b276]">0{index + 1}</span><Icon className="mt-0.5 h-4 w-4 shrink-0 text-[#d8b276]" /><div><h3 className="text-sm font-semibold">{item.title}</h3><p className="mt-1 text-sm text-white/55">{item.text}</p></div></article>; })}
					</div>
				</div>
			</section>

			<section id="safety" className="scroll-mt-20 bg-[#151412] py-16 text-white sm:py-20">
				<div className="container-page">
					<div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
						<div>
							<p className="eyebrow !text-[#d8b276]">Booking safety</p>
							<h2 className="mt-2 font-serif text-3xl font-medium sm:text-4xl">Your money stays protected</h2>
						</div>
						<p className="max-w-xl text-sm leading-relaxed text-white/55">You apply first. Payment only starts after the hostel manager approves your seat.</p>
					</div>
					<div className="relative mt-10 grid gap-7 md:grid-cols-3 md:gap-10 md:before:absolute md:before:left-[12%] md:before:right-[12%] md:before:top-5 md:before:h-px md:before:bg-[#d8b276]/30">
						{safetySteps.map((step) => (
							<article key={step.number} className="relative">
								<span className="relative z-10 flex h-10 w-10 items-center justify-center rounded-full border border-[#d8b276]/50 bg-[#151412] font-serif text-sm text-[#e8c992]">{step.number}</span>
								<h3 className="mt-4 text-sm font-semibold text-white">{step.title}</h3><p className="mt-1.5 max-w-sm text-sm leading-relaxed text-white/55">{step.text}</p>
							</article>
						))}
					</div>
				</div>
			</section>
		</>
	);
}
