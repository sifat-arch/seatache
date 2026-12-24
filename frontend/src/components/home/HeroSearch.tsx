"use client";

import { ArrowRight, MapPin, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { CITY_OPTIONS } from "@/lib/constants";

export function HeroSearch() {
	const router = useRouter();
	const [search, setSearch] = useState("");
	const [city, setCity] = useState("");

	const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		const params = new URLSearchParams();
		if (search.trim()) params.set("search", search.trim());
		if (city) params.set("city", city);
		const query = params.toString();
		router.push(query ? `/hostels?${query}` : "/hostels");
	};

	return (
		<form
			onSubmit={handleSubmit}
			className="mt-7 rounded-2xl border border-white/15 bg-white/10 p-2.5 shadow-2xl shadow-ink-950/20 backdrop-blur-md"
		>
			<div className="flex flex-col gap-2 md:flex-row md:items-center">
				<div className="relative flex-1">
					<Search className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 h-[18px] w-[18px] -translate-y-1/2 text-ink-400" />
					<input
						type="search"
						value={search}
						onChange={(event) => setSearch(event.target.value)}
						placeholder="Search by hostel name, area or city…"
						aria-label="Search hostels"
						className="h-12 w-full rounded-xl border border-transparent bg-white pl-11 pr-4 text-sm text-ink-900 outline-none transition placeholder:text-ink-400 focus:border-brand-400 focus:ring-2 focus:ring-brand-300/40"
					/>
				</div>
				<div className="md:w-48">
					<Select
						aria-label="Filter by city"
						value={city}
						onChange={(event) => setCity(event.target.value)}
						className="h-12 !border-transparent !shadow-none"
					>
						<option value="">All cities</option>
						{CITY_OPTIONS.map((item) => (
							<option key={item} value={item}>
								{item}
							</option>
						))}
					</Select>
				</div>
				<Button type="submit" size="lg" className="h-12 md:px-7">
					Find a seat
					<ArrowRight className="h-4 w-4" />
				</Button>
			</div>
		</form>
	);
}

export function HeroLocationPills() {
	return (
		<div className="mt-5 flex flex-wrap items-center gap-2 text-xs text-brand-100">
			<span className="inline-flex items-center gap-1.5">
				<MapPin className="h-3.5 w-3.5" />
				Popular cities:
			</span>
			{CITY_OPTIONS.slice(0, 4).map((item) => (
				<a
					key={item}
					href={`/hostels?city=${encodeURIComponent(item)}`}
					className="rounded-full border border-white/20 bg-white/10 px-2.5 py-1 font-medium text-white transition hover:bg-white/20"
				>
					{item}
				</a>
			))}
		</div>
	);
}
