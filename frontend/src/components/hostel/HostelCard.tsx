import { ArrowRight, BedDouble, MapPin, Star } from "lucide-react";
import Link from "next/link";
import { GenderBadge } from "@/components/ui/Badge";
import { buttonClasses } from "@/components/ui/Button";
import { formatCurrency } from "@/lib/format";
import type { HostelSummary } from "@/types";

export function HostelCard({ hostel }: { hostel: HostelSummary }) {
	const image = hostel.images?.[0];
	const ratingLabel = hostel.reviewCount
		? `${Number(hostel.averageRating).toFixed(1)} (${hostel.reviewCount})`
		: "New";

	return (
		<article className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#201e1a] text-white shadow-card transition duration-200 hover:-translate-y-0.5 hover:border-[#d8b276]/40 hover:shadow-card-hover">
			<Link
				href={`/hostels/${hostel.id}`}
				className="relative block h-48 overflow-hidden bg-ink-100"
			>
				{image ? (
					<img
						src={image}
						alt={hostel.name}
						loading="lazy"
						className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
					/>
				) : (
					<div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-brand-100 to-brand-50">
						<BedDouble className="h-10 w-10 text-brand-500" />
					</div>
				)}
				<div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
					<GenderBadge
						gender={hostel.genderType}
						className="bg-white/95 shadow-sm backdrop-blur"
					/>
					{hostel.isFeatured ? (
						<span className="inline-flex items-center rounded-full bg-amber-400 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-amber-950 shadow-sm">
							Featured
						</span>
					) : null}
				</div>
				<div className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-ink-800 shadow-sm backdrop-blur">
					<Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
					{ratingLabel}
				</div>
			</Link>

			<div className="flex flex-1 flex-col p-5">
				<div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-white/55">
					<span className="inline-flex items-center gap-1">
						<MapPin className="h-3.5 w-3.5 text-brand-600" />
						{hostel.area}, {hostel.city}
					</span>
					<span className="text-ink-300">•</span>
					<span className="inline-flex items-center gap-1">
						<BedDouble className="h-3.5 w-3.5" />
						{hostel.roomCount} {hostel.roomCount === 1 ? "room" : "rooms"}
					</span>
				</div>

				<h3 className="mt-1.5 text-lg font-semibold tracking-tight text-white">
					<Link href={`/hostels/${hostel.id}`} className="hover:text-brand-700">
						{hostel.name}
					</Link>
				</h3>
				<p className="mt-1 line-clamp-2 text-sm leading-relaxed text-white/60">
					{hostel.description}
				</p>

				<div className="mt-3 flex flex-wrap gap-1.5">
					{hostel.amenities.slice(0, 3).map((amenity) => (
						<span
							key={amenity}
							className="rounded-md bg-white/5 px-2 py-1 text-[11px] font-medium text-white/65"
						>
							{amenity}
						</span>
					))}
					{hostel.amenities.length > 3 ? (
						<span className="rounded-md bg-white/5 px-2 py-1 text-[11px] font-medium text-white/50">
							+{hostel.amenities.length - 3}
						</span>
					) : null}
				</div>

				<div className="mt-auto flex items-end justify-between gap-3 border-t border-white/10 pt-4">
					<div>
						<p className="text-[11px] font-medium uppercase tracking-wide text-white/45">
							Starting from
						</p>
						<p className="text-lg font-bold text-[#e8c992]">
							{formatCurrency(hostel.startingPrice)}
						<span className="text-xs font-normal text-white/50"> /month</span>
						</p>
					</div>
					<Link
						href={`/hostels/${hostel.id}`}
						className={buttonClasses("primary", "sm")}
					>
						View rooms
						<ArrowRight className="h-3.5 w-3.5" />
					</Link>
				</div>
			</div>
		</article>
	);
}
