"use client";

import {
	ArrowLeft,
	Bath,
	BedDouble,
	Building2,
	CheckCircle2,
	MapPin,
	Phone,
	ShieldCheck,
	Star,
	Users,
} from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { ApplyModal } from "@/components/hostel/ApplyModal";
import { ReviewsSection } from "@/components/hostel/ReviewsSection";
import { RoomCard } from "@/components/hostel/RoomCard";
import { SeatLegend } from "@/components/hostel/SeatBadge";
import { GenderBadge } from "@/components/ui/Badge";
import { ButtonLink, buttonClasses } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { useAuth } from "@/context/AuthContext";
import { useFetch } from "@/hooks/useFetch";
import {
	formatCurrency,
	getInitials,
	toNumber,
} from "@/lib/format";
import type {
	Booking,
	HostelDetails,
	RoomWithSeats,
	Seat,
} from "@/types";

function findSeatInRooms(
	rooms: RoomWithSeats[],
	seatId: string,
): { room: RoomWithSeats; seat: Seat } | null {
	for (const room of rooms) {
		const seat = room.seats.find((item) => item.id === seatId);
		if (seat) return { room, seat };
	}
	return null;
}

export function HostelDetailsClient({ hostelId }: { hostelId: string }) {
	const router = useRouter();
	const searchParams = useSearchParams();
	const { user, loading: authLoading } = useAuth();
	const {
		data: hostel,
		loading,
		error,
		refetch,
	} = useFetch<HostelDetails>(`/hostels/${hostelId}`);

	const [activeImage, setActiveImage] = useState(0);
	const [applyOpen, setApplyOpen] = useState(false);
	const [applySeat, setApplySeat] = useState<Seat | null>(null);
	const [applyRoom, setApplyRoom] = useState<RoomWithSeats | null>(null);
	const autoOpenedRef = useRef(false);

	const seatParam = searchParams.get("seat");

	useEffect(() => {
		if (!hostel) return;
		if (activeImage >= (hostel.images?.length ?? 0)) {
			setActiveImage(0);
		}
	}, [hostel, activeImage]);

	useEffect(() => {
		if (!hostel || !seatParam || autoOpenedRef.current || authLoading) return;
		const found = findSeatInRooms(hostel.rooms, seatParam);
		if (!found || found.seat.status !== "AVAILABLE") {
			autoOpenedRef.current = true;
			return;
		}
		if (!user) {
			autoOpenedRef.current = true;
			router.replace(
				`/login?redirect=${encodeURIComponent(`/hostels/${hostelId}?seat=${seatParam}`)}`,
			);
			return;
		}
		autoOpenedRef.current = true;
		if (user.role !== "STUDENT") {
			toast.error("Only students can apply for a seat.");
			return;
		}
		setApplySeat(found.seat);
		setApplyRoom(found.room);
		setApplyOpen(true);
		router.replace(`/hostels/${hostelId}`, { scroll: false });
	}, [hostel, seatParam, user, authLoading, hostelId, router]);

	const handleSelectSeat = (room: RoomWithSeats, seat: Seat) => {
		if (seat.status !== "AVAILABLE") return;
		if (!user) {
			toast.info("Please log in as a student to apply for a seat.");
			router.push(
				`/login?redirect=${encodeURIComponent(`/hostels/${hostelId}?seat=${seat.id}`)}`,
			);
			return;
		}
		if (user.role !== "STUDENT") {
			toast.error("Only students can apply for seats.");
			return;
		}
		setApplySeat(seat);
		setApplyRoom(room);
		setApplyOpen(true);
	};

	const handleApplied = (booking: Booking) => {
		setApplyOpen(false);
		router.push(`/dashboard/student/bookings/${booking.id}`);
	};

	if (loading && !hostel) {
		return (
			<div className="hostel-detail-theme min-h-screen bg-[#151412]">
				<div className="container-page space-y-6 py-8">
					<Skeleton className="h-5 w-40" />
					<Skeleton className="aspect-[16/8] w-full rounded-2xl" />
					<div className="grid gap-6 lg:grid-cols-[1fr_340px]">
						<div className="space-y-4">
							<Skeleton className="h-8 w-2/3" />
							<Skeleton className="h-4 w-1/3" />
							<Skeleton className="h-24 w-full" />
							<Skeleton className="h-40 w-full rounded-2xl" />
						</div>
						<Skeleton className="h-72 w-full rounded-2xl" />
					</div>
				</div>
			</div>
		);
	}

	if (error || !hostel) {
		return (
			<div className="hostel-detail-theme min-h-screen bg-[#151412]">
				<div className="container-page py-12">
					<ErrorState
						title="Could not load this hostel"
						message={
							error ??
							"This hostel may not exist or is not currently available to the public."
						}
						onRetry={() => void refetch()}
						action={
							<ButtonLink href="/hostels" variant="primary" size="sm">
								Browse all hostels
							</ButtonLink>
						}
					/>
				</div>
			</div>
		);
	}

	const images = hostel.images ?? [];
	const totalSeats = hostel.rooms.reduce(
		(sum, room) => sum + room.seats.length,
		0,
	);
	const availableSeats = hostel.rooms.reduce(
		(sum, room) =>
			sum + room.seats.filter((seat) => seat.status === "AVAILABLE").length,
		0,
	);

	return (
		<div className="hostel-detail-theme min-h-screen bg-[#151412] pb-16 text-white">
			<div className="container-page pt-6">
				<Link
					href="/hostels"
					className="inline-flex items-center gap-1.5 text-sm font-medium text-white/60 transition hover:text-[#e8c992]"
				>
					<ArrowLeft className="h-4 w-4" />
					Back to all hostels
				</Link>

				<div className="relative mt-4 overflow-hidden rounded-2xl bg-[#201e1a] shadow-2xl shadow-black/30 sm:rounded-3xl">
					<div className="aspect-[16/10] w-full sm:aspect-[16/7]">
						{images.length > 0 ? (
							<img
								src={images[activeImage] ?? images[0]}
								alt={`${hostel.name} photo ${activeImage + 1}`}
								className="h-full w-full object-cover"
							/>
						) : (
							<div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-brand-100 to-brand-50">
								<Building2 className="h-14 w-14 text-brand-500" />
							</div>
						)}
					</div>
					<div className="absolute left-4 top-4 flex flex-wrap gap-2">
						<GenderBadge
							gender={hostel.genderType}
							className="bg-white/95 shadow-sm backdrop-blur"
						/>
						{hostel.isFeatured ? (
							<span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-amber-950 shadow-sm">
								<Star className="h-3 w-3 fill-amber-900" />
								Featured
							</span>
						) : null}
					</div>
				</div>

				{images.length > 1 ? (
					<div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1">
						{images.map((image, index) => (
							<button
								key={`${image}-${index}`}
								type="button"
								onClick={() => setActiveImage(index)}
								aria-label={`Show photo ${index + 1}`}
								className={`relative h-16 w-24 shrink-0 overflow-hidden rounded-xl border-2 transition ${
									activeImage === index
									? "border-[#d8b276] ring-2 ring-[#d8b276]/25"
										: "border-transparent opacity-75 hover:opacity-100"
								}`}
							>
								<img
									src={image}
									alt=""
									className="h-full w-full object-cover"
								/>
							</button>
						))}
					</div>
				) : null}
			</div>

			<div className="container-page mt-8">
				<div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
					<div className="min-w-0 space-y-10">
						<section>
							<div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-white/55">
								<span className="inline-flex items-center gap-1.5">
									<MapPin className="h-4 w-4 text-[#d8b276]" />
									{hostel.area}, {hostel.city}
								</span>
								<span className="text-white/20">•</span>
								<span className="inline-flex items-center gap-1.5">
									<Star className="h-4 w-4 fill-amber-400 text-amber-400" />
									{hostel.reviewCount > 0
										? `${Number(hostel.averageRating).toFixed(1)} (${hostel.reviewCount} ${hostel.reviewCount === 1 ? "review" : "reviews"})`
										: "No reviews yet"}
								</span>
							</div>
							<h1 className="mt-2 font-serif text-3xl font-medium tracking-tight text-white sm:text-4xl">
								{hostel.name}
							</h1>
							<p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-white/65 sm:text-base">
								{hostel.description}
							</p>
						</section>

						<section>
							<h2 className="font-serif text-2xl font-medium tracking-tight text-white">
								Amenities
							</h2>
							{hostel.amenities.length > 0 ? (
								<div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
									{hostel.amenities.map((amenity) => (
										<div
											key={amenity}
											className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#201e1a] px-3 py-2.5 text-sm text-white/75"
										>
											<CheckCircle2 className="h-4 w-4 shrink-0 text-[#d8b276]" />
											{amenity}
										</div>
									))}
								</div>
							) : (
								<p className="mt-2 text-sm text-white/50">
									No amenities listed yet.
								</p>
							)}
						</section>

						<section>
							<h2 className="font-serif text-2xl font-medium tracking-tight text-white">
								House rules
							</h2>
							{hostel.rules.length > 0 ? (
								<ul className="mt-3 space-y-2 rounded-2xl border border-white/10 bg-[#201e1a] p-4">
									{hostel.rules.map((rule) => (
										<li
											key={rule}
											className="flex items-start gap-2.5 text-sm text-white/70"
										>
										<ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#d8b276]" />
											<span>{rule}</span>
										</li>
									))}
								</ul>
							) : (
								<p className="mt-2 text-sm text-white/50">
									No specific rules listed by the manager.
								</p>
							)}
						</section>

						<section id="rooms" className="scroll-mt-24">
							<div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
								<div>
									<h2 className="font-serif text-2xl font-medium tracking-tight text-white">
										Rooms &amp; seats
									</h2>
									<p className="mt-1 text-sm text-white/55">
										{hostel.rooms.length}{" "}
										{hostel.rooms.length === 1 ? "room" : "rooms"} ·{" "}
										{availableSeats} of {totalSeats} seats available
									</p>
								</div>
								<SeatLegend />
							</div>

							{hostel.rooms.length === 0 ? (
								<EmptyState
									className="mt-4 border-white/15 bg-[#201e1a] [&_h3]:text-white [&_p]:text-white/60 [&>div:first-child]:bg-white/5 [&>div:first-child]:text-[#d8b276]"
									icon={BedDouble}
									title="No rooms published yet"
									description="The manager has not added any rooms to this hostel yet. Please check back later."
								/>
							) : (
								<div className="mt-4 space-y-4">
									{hostel.rooms.map((room) => (
										<RoomCard
											key={room.id}
											room={room}
											onSelectSeat={(seat) => handleSelectSeat(room, seat)}
											interactive={!user || user.role === "STUDENT"}
										/>
									))}
								</div>
							)}
						</section>

						<ReviewsSection hostel={hostel} onChanged={refetch} />
					</div>

					<aside className="lg:sticky lg:top-24 lg:h-fit">
						<div className="rounded-2xl border border-white/10 bg-[#201e1a] p-5 shadow-2xl shadow-black/20">
							<p className="text-xs font-semibold uppercase tracking-wide text-[#d8b276]">
								Starting from
							</p>
							<p className="mt-1 text-2xl font-bold tracking-tight text-white">
								{formatCurrency(hostel.startingPrice)}
								<span className="text-sm font-normal text-white/50"> /month</span>
							</p>
							<div className="mt-4 space-y-2.5 border-t border-white/10 pt-4 text-sm">
								<div className="flex items-center justify-between gap-3">
									<span className="text-white/55">Admission fee</span>
									<span className="font-semibold text-white/85">
										{formatCurrency(hostel.admissionFee)}
									</span>
								</div>
								<div className="flex items-center justify-between gap-3">
									<span className="text-white/55">Available seats</span>
									<span className="font-semibold text-[#d8b276]">
										{availableSeats}
									</span>
								</div>
								<div className="flex items-center justify-between gap-3">
									<span className="text-white/55">Hostel type</span>
									<span className="font-semibold text-white/85">
										{hostel.genderType === "MALE"
											? "Male only"
											: hostel.genderType === "FEMALE"
												? "Female only"
												: "Co-ed"}
									</span>
								</div>
							</div>

							<a href="#rooms" className={buttonClasses("primary", "md", "mt-5 w-full bg-[#a17b43] text-[#17130e] hover:bg-[#bd955a]")}>
								<BedDouble className="h-4 w-4" />
								Choose a seat
							</a>
							<p className="mt-2 text-center text-[11px] leading-relaxed text-white/40">
								Apply first. Pay only after the manager approves your
								application.
							</p>

							<div className="mt-5 border-t border-white/10 pt-4">
								<p className="text-xs font-semibold uppercase tracking-wide text-white/40">
									Managed by
								</p>
								<div className="mt-2.5 flex items-center gap-3">
									<span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#d8b276]/15 text-xs font-bold text-[#e8c992]">
										{hostel.manager?.avatar ? (
											<img
												src={hostel.manager.avatar}
												alt={hostel.manager.name}
												className="h-full w-full object-cover"
											/>
										) : (
											getInitials(hostel.manager?.name)
										)}
									</span>
									<div className="min-w-0">
										<p className="truncate text-sm font-semibold text-white">
											{hostel.manager?.name ?? "Hostel manager"}
										</p>
										{hostel.manager?.phone ? (
											<p className="mt-0.5 inline-flex items-center gap-1 text-xs text-white/55">
												<Phone className="h-3 w-3" />
												{hostel.manager.phone}
											</p>
										) : null}
									</div>
								</div>
							</div>

							<div className="mt-4 border-t border-white/10 pt-4">
								<p className="text-xs font-semibold uppercase tracking-wide text-white/40">
									Location
								</p>
								<p className="mt-2 flex items-start gap-2 text-sm text-white/65">
									<MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#d8b276]" />
									<span>
										{hostel.address}
										<br />
										{hostel.area}, {hostel.city}
									</span>
								</p>
							</div>

							<div className="mt-4 flex flex-wrap gap-2 border-t border-white/10 pt-4 text-xs text-white/55">
								<span className="inline-flex items-center gap-1.5 rounded-lg bg-white/5 px-2 py-1">
									<Users className="h-3.5 w-3.5" />
									{totalSeats} total seats
								</span>
								{hostel.rooms.some((room) => room.attachedBath) ? (
									<span className="inline-flex items-center gap-1.5 rounded-lg bg-white/5 px-2 py-1">
										<Bath className="h-3.5 w-3.5" />
										Attached baths
									</span>
								) : null}
							</div>
						</div>
					</aside>
				</div>
			</div>

			<ApplyModal
				open={applyOpen}
				onClose={() => setApplyOpen(false)}
				seat={applySeat}
				room={applyRoom}
				hostel={{
					id: hostel.id,
					name: hostel.name,
					admissionFee: toNumber(hostel.admissionFee),
				}}
				onApplied={handleApplied}
			/>
		</div>
	);
}
