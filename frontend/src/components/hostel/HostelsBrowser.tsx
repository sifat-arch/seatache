"use client";

import {
	RotateCcw,
	Search,
	SearchX,
	SlidersHorizontal,
	X,
} from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { HostelCard } from "@/components/hostel/HostelCard";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Input } from "@/components/ui/Input";
import { Pagination } from "@/components/ui/Pagination";
import { Select } from "@/components/ui/Select";
import { HostelCardSkeleton } from "@/components/ui/Skeleton";
import { useDebounce } from "@/hooks/useDebounce";
import { useFetch } from "@/hooks/useFetch";
import { cn } from "@/lib/cn";
import {
	AMENITY_OPTIONS,
	CITY_OPTIONS,
	GENDER_LABELS,
	GENDER_OPTIONS,
	SORT_OPTIONS,
} from "@/lib/constants";
import type { GenderType, HostelSummary, PaginationMeta } from "@/types";

const PAGE_LIMIT = 12;

export function HostelsBrowser() {
	const router = useRouter();
	const pathname = usePathname();
	const searchParams = useSearchParams();
	const [filtersOpen, setFiltersOpen] = useState(false);

	const searchParam = searchParams.get("search") ?? "";
	const cityParam = searchParams.get("city") ?? "";
	const genderParam = searchParams.get("genderType") ?? "";
	const minPriceParam = searchParams.get("minPrice") ?? "";
	const maxPriceParam = searchParams.get("maxPrice") ?? "";
	const amenitiesParam = searchParams.get("amenities") ?? "";
	const sortParam = searchParams.get("sort") ?? "newest";
	const pageParam = Number(searchParams.get("page") ?? "1") || 1;

	const [searchInput, setSearchInput] = useState(searchParam);
	const [minPriceInput, setMinPriceInput] = useState(minPriceParam);
	const [maxPriceInput, setMaxPriceInput] = useState(maxPriceParam);

	const debouncedSearch = useDebounce(searchInput, 400);
	const debouncedMin = useDebounce(minPriceInput, 500);
	const debouncedMax = useDebounce(maxPriceInput, 500);

	const selectedAmenities = useMemo(
		() =>
			amenitiesParam
				? amenitiesParam
						.split(",")
						.map((item) => item.trim())
						.filter(Boolean)
				: [],
		[amenitiesParam],
	);

	useEffect(() => {
		setSearchInput(searchParam);
	}, [searchParam]);

	useEffect(() => {
		setMinPriceInput(minPriceParam);
	}, [minPriceParam]);

	useEffect(() => {
		setMaxPriceInput(maxPriceParam);
	}, [maxPriceParam]);

	const updateParams = (
		updates: Record<string, string | undefined>,
		resetPage = true,
	) => {
		const params = new URLSearchParams(searchParams.toString());
		for (const [key, value] of Object.entries(updates)) {
			if (value === undefined || value === "") {
				params.delete(key);
			} else {
				params.set(key, value);
			}
		}
		if (resetPage && !("page" in updates)) {
			params.delete("page");
		}
		const query = params.toString();
		router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
	};

	useEffect(() => {
		if (debouncedSearch !== searchParam) {
			updateParams({ search: debouncedSearch.trim() || undefined });
		}
	}, [debouncedSearch]);

	useEffect(() => {
		const minValue = debouncedMin.trim();
		const maxValue = debouncedMax.trim();
		const minNumber = minValue ? Number(minValue) : undefined;
		const maxNumber = maxValue ? Number(maxValue) : undefined;
		const invalidRange =
			minNumber !== undefined &&
			maxNumber !== undefined &&
			!Number.isNaN(minNumber) &&
			!Number.isNaN(maxNumber) &&
			minNumber > maxNumber;

		if (invalidRange) return;

		const updates: Record<string, string | undefined> = {};
		if (minValue !== minPriceParam) updates.minPrice = minValue || undefined;
		if (maxValue !== maxPriceParam) updates.maxPrice = maxValue || undefined;
		if (Object.keys(updates).length > 0) {
			updateParams(updates);
		}
	}, [debouncedMin, debouncedMax]);

	const apiQuery = useMemo(() => {
		const params = new URLSearchParams();
		if (searchParam.trim()) params.set("search", searchParam.trim());
		if (cityParam) params.set("city", cityParam);
		if (genderParam) params.set("genderType", genderParam);
		if (minPriceParam) params.set("minPrice", minPriceParam);
		if (maxPriceParam) params.set("maxPrice", maxPriceParam);
		if (amenitiesParam) params.set("amenities", amenitiesParam);
		if (sortParam) params.set("sort", sortParam);
		params.set("page", String(pageParam));
		params.set("limit", String(PAGE_LIMIT));
		return params.toString();
	}, [
		searchParam,
		cityParam,
		genderParam,
		minPriceParam,
		maxPriceParam,
		amenitiesParam,
		sortParam,
		pageParam,
	]);

	const { data, meta, loading, error, refetch } = useFetch<
		HostelSummary[],
		PaginationMeta
	>(`/hostels?${apiQuery}`);

	const activeFilterCount =
		[cityParam, genderParam, minPriceParam, maxPriceParam].filter(Boolean)
			.length + selectedAmenities.length;

	const rangeError =
		minPriceInput &&
		maxPriceInput &&
		Number(minPriceInput) > Number(maxPriceInput)
			? "Minimum price cannot be greater than maximum price."
			: null;

	const clearFilters = () => {
		setSearchInput("");
		setMinPriceInput("");
		setMaxPriceInput("");
		router.push(pathname);
	};

	const toggleAmenity = (amenity: string) => {
		const next = selectedAmenities.includes(amenity)
			? selectedAmenities.filter((item) => item !== amenity)
			: [...selectedAmenities, amenity];
		updateParams({ amenities: next.join(",") || undefined });
	};

	const handlePageChange = (nextPage: number) => {
		updateParams(
			{ page: nextPage <= 1 ? undefined : String(nextPage) },
			false,
		);
		window.scrollTo({ top: 0, behavior: "smooth" });
	};

	const hasActiveFilters = Boolean(
		searchParam || activeFilterCount > 0 || sortParam !== "newest",
	);

	return (
		<div className="min-h-screen bg-[#151412] pb-16 text-white">
			<section className="relative isolate overflow-hidden border-b border-white/10 bg-[#11100f] py-12 text-white sm:py-14">
				<div className="absolute inset-0 -z-20 bg-[url('https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=1800&q=85')] bg-cover bg-center" aria-hidden="true" />
				<div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#11100f]/95 via-[#11100f]/85 to-[#11100f]/55" aria-hidden="true" />
				<div className="container-page">
					<p className="eyebrow">Verified student hostels</p>
					<h1 className="mt-2 font-serif text-3xl font-medium tracking-tight text-white sm:text-4xl">
						Find your next home
					</h1>
					<p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/65 sm:text-base">
						Search by hostel name, area, or city. Every listing shows live seat
						availability so you can apply with confidence.
					</p>

					<div className="relative mt-5 max-w-2xl">
						<Search className="pointer-events-none absolute left-4 top-1/2 h-4.5 w-4.5 h-[18px] w-[18px] -translate-y-1/2 text-[#a17b43]" />
						<input
							type="search"
							value={searchInput}
							onChange={(event) => setSearchInput(event.target.value)}
							placeholder="Search by hostel name, area or city…"
							aria-label="Search hostels"
							className="h-12 w-full rounded-2xl border border-white/15 bg-[#211f1b] pl-11 pr-4 text-sm text-white shadow-sm outline-none transition placeholder:text-white/40 focus:border-[#d8b276] focus:ring-2 focus:ring-[#d8b276]/20"
						/>
					</div>
				</div>
			</section>

			<div className="container-page pt-6">
				<div className="flex flex-col gap-6 lg:flex-row">
					<aside className="lg:w-64 lg:shrink-0">
						<button
							type="button"
							onClick={() => setFiltersOpen((value) => !value)}
							className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-[#201e1a] px-4 py-3 text-sm font-semibold text-white shadow-sm lg:hidden"
							aria-expanded={filtersOpen}
						>
							<span className="inline-flex items-center gap-2">
								<SlidersHorizontal className="h-4 w-4 text-[#d8b276]" />
								Filters
								{activeFilterCount > 0 ? (
									<span className="rounded-full bg-[#d8b276]/15 px-2 py-0.5 text-[11px] font-bold text-[#e8c992]">
										{activeFilterCount}
									</span>
								) : null}
							</span>
							{filtersOpen ? (
								<X className="h-4 w-4" />
							) : (
								<SlidersHorizontal className="h-4 w-4 text-white/40" />
							)}
						</button>

						<div
							className={cn(
								"mt-3 rounded-2xl border border-white/10 bg-[#201e1a] p-5 shadow-card lg:sticky lg:top-24 lg:mt-0 lg:block",
								filtersOpen ? "block" : "hidden",
							)}
						>
							<div className="flex items-center justify-between gap-2">
								<h2 className="text-sm font-semibold text-white">Filters</h2>
								{hasActiveFilters ? (
									<button
										type="button"
										onClick={clearFilters}
										className="inline-flex items-center gap-1 text-xs font-semibold text-[#e8c992] hover:text-white"
									>
										<RotateCcw className="h-3 w-3" />
										Clear all
									</button>
								) : null}
							</div>

							<div className="mt-4 space-y-4">
								<Select
									label="City"
									className="!border-white/15 !bg-[#171614] !text-white focus:!border-[#d8b276] focus:!ring-[#d8b276]/20"
									value={cityParam}
									onChange={(event) =>
										updateParams({ city: event.target.value || undefined })
									}
								>
									<option value="">All cities</option>
									{CITY_OPTIONS.map((city) => (
										<option key={city} value={city}>
											{city}
										</option>
									))}
									{cityParam && !CITY_OPTIONS.includes(cityParam) ? (
										<option value={cityParam}>{cityParam}</option>
									) : null}
								</Select>

								<Select
									label="Hostel type"
									className="!border-white/15 !bg-[#171614] !text-white focus:!border-[#d8b276] focus:!ring-[#d8b276]/20"
									value={genderParam}
									onChange={(event) =>
										updateParams({
											genderType: event.target.value || undefined,
										})
									}
								>
									<option value="">Any type</option>
									{GENDER_OPTIONS.map((gender: GenderType) => (
										<option key={gender} value={gender}>
											{GENDER_LABELS[gender]}
										</option>
									))}
								</Select>

								<div>
									<p className="mb-1.5 text-sm font-medium text-white/80">
										Monthly rent (USD)
									</p>
									<div className="grid grid-cols-2 gap-2">
										<Input
											type="number"
											min={0}
											inputMode="numeric"
											placeholder="Min"
										className="!border-white/15 !bg-[#171614] !text-white placeholder:!text-white/35 focus:!border-[#d8b276] focus:!ring-[#d8b276]/20"
											aria-label="Minimum price"
											value={minPriceInput}
											onChange={(event) => setMinPriceInput(event.target.value)}
										/>
										<Input
											type="number"
											min={0}
											inputMode="numeric"
											placeholder="Max"
										className="!border-white/15 !bg-[#171614] !text-white placeholder:!text-white/35 focus:!border-[#d8b276] focus:!ring-[#d8b276]/20"
											aria-label="Maximum price"
											value={maxPriceInput}
											onChange={(event) => setMaxPriceInput(event.target.value)}
										/>
									</div>
									{rangeError ? (
										<p className="mt-1.5 text-xs font-medium text-rose-600">
											{rangeError}
										</p>
									) : null}
								</div>

								<div>
									<p className="mb-2 text-sm font-medium text-white/80">
										Amenities
									</p>
									<div className="flex flex-wrap gap-1.5">
										{AMENITY_OPTIONS.map((amenity) => {
											const active = selectedAmenities.includes(amenity);
											return (
												<button
													key={amenity}
													type="button"
													onClick={() => toggleAmenity(amenity)}
													aria-pressed={active}
													className={cn(
														"rounded-full border px-2.5 py-1 text-xs font-medium transition",
														active
										? "border-[#d8b276]/70 bg-[#d8b276]/15 text-[#e8c992]"
										: "border-white/15 bg-[#171614] text-white/65 hover:border-[#d8b276]/50 hover:bg-white/5",
													)}
												>
													{amenity}
												</button>
											);
										})}
									</div>
								</div>

								<Select
									label="Sort by"
									className="!border-white/15 !bg-[#171614] !text-white focus:!border-[#d8b276] focus:!ring-[#d8b276]/20"
									value={sortParam}
									onChange={(event) =>
										updateParams({
											sort:
												event.target.value === "newest"
													? undefined
													: event.target.value,
										})
									}
								>
									{SORT_OPTIONS.map((option) => (
										<option key={option.value} value={option.value}>
											{option.label}
										</option>
									))}
								</Select>
							</div>
						</div>
					</aside>

					<div className="min-w-0 flex-1">
						<div className="mb-4 flex flex-wrap items-center justify-between gap-2">
							<p className="text-sm text-white/55">
								{loading ? (
									"Loading hostels…"
								) : (
									<>
										<span className="font-semibold text-[#e8c992]">
											{meta?.total ?? 0}
										</span>{" "}
										{(meta?.total ?? 0) === 1 ? "hostel" : "hostels"} found
										{pageParam > 1 && meta
											? ` · page ${pageParam} of ${Math.max(meta.totalPages, 1)}`
											: ""}
									</>
								)}
							</p>
							{searchParam ? (
								<p className="text-xs text-white/45">
									Results for “{searchParam}”
								</p>
							) : null}
						</div>

						{loading ? (
							<div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
								{Array.from({ length: 6 }).map((_, index) => (
									<HostelCardSkeleton key={index} />
								))}
							</div>
						) : error ? (
							<ErrorState
								title="Could not load hostels"
								message={error}
								onRetry={() => void refetch()}
							/>
						) : !data || data.length === 0 ? (
							<EmptyState
								icon={SearchX}
								title="No hostels found — try clearing filters"
								description="We could not find any hostels matching your search. Try a different area, widen your price range, or clear all filters."
								className="border-white/15 bg-[#201e1a] [&_h3]:text-white [&_p]:text-white/60 [&>div:first-child]:bg-white/5 [&>div:first-child]:text-[#d8b276]"
								action={
									<Button variant="primary" onClick={clearFilters}>
										<RotateCcw className="h-4 w-4" />
										Clear all filters
									</Button>
								}
							/>
						) : (
							<>
								<div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
									{data.map((hostel) => (
										<HostelCard key={hostel.id} hostel={hostel} />
									))}
								</div>
								<Pagination
									className="mt-8"
									page={meta?.page ?? pageParam}
									totalPages={meta?.totalPages ?? 1}
									onPageChange={handlePageChange}
								/>
							</>
						)}
					</div>
				</div>
			</div>
		</div>
	);
}
