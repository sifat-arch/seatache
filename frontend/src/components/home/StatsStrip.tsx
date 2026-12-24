"use client";

import { Building2, CalendarClock, MapPin, ShieldCheck } from "lucide-react";
import { useFetch } from "@/hooks/useFetch";
import type { HostelSummary, PaginationMeta } from "@/types";

export function StatsStrip() {
	const { data, meta } = useFetch<HostelSummary[], PaginationMeta>(
		"/hostels?limit=1",
	);

	const totalHostels = meta?.total;

	const stats = [
		{
			label: "Verified hostels",
			value: totalHostels !== undefined ? String(totalHostels) : "—",
			hint: "Approved by our admin team",
			icon: Building2,
		},
		{
			label: "Cities covered",
			value: "8",
			hint: "Across Bangladesh",
			icon: MapPin,
		},
		{
			label: "Payment window",
			value: "24h",
			hint: "To pay after approval",
			icon: CalendarClock,
		},
		{
			label: "Double bookings",
			value: "0",
			hint: "One seat, one confirmed student",
			icon: ShieldCheck,
		},
	];

	return (
		<section className="border-y border-white/10 bg-[#1b1916] py-10 text-white">
			<div className="container-page">
				<div className="grid grid-cols-2 gap-6 lg:grid-cols-4">
					{stats.map((stat) => {
						const Icon = stat.icon;
						return (
							<div key={stat.label} className="flex items-start gap-3.5">
								<span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#d8b276]/10 text-[#e8c992]">
									<Icon className="h-5 w-5" />
								</span>
								<div>
									<p className="text-2xl font-bold tracking-tight text-white">
										{stat.value}
										{stat.value === "—" && data ? "0" : ""}
									</p>
									<p className="text-sm font-medium text-white/80">{stat.label}</p>
									<p className="mt-0.5 text-xs text-white/45">{stat.hint}</p>
								</div>
							</div>
						);
					})}
				</div>
			</div>
		</section>
	);
}
