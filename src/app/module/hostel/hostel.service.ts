import httpStatus from "http-status";
import {
	ApprovalStatus,
	BookingStatus,
	Role,
} from "../../../generated/prisma/enums.js";
import { Prisma } from "../../../generated/prisma/client.js";
import { prisma } from "../../lib/prisma.js";
import { AppError } from "../../utils/AppError.js";
import { buildMeta, getPagination } from "../../utils/pagination.js";
import { slugify } from "../../utils/slugify.js";
import { expireOverdueBookings } from "../booking/booking.lifecycle.js";
import type { IRequestUser } from "../auth/auth.interface.js";
import type {
	IAdminHostelListQuery,
	IAdminUpdateHostelPayload,
	ICreateHostelPayload,
	IHostelListQuery,
	IUpdateHostelPayload,
} from "./hostel.interface.js";

const managerPublicSelect = {
	id: true,
	name: true,
	phone: true,
	avatar: true,
} satisfies Prisma.UserSelect;

const publicHostelInclude = {
	manager: { select: managerPublicSelect },
	reviews: { select: { rating: true } },
	_count: { select: { rooms: true } },
} satisfies Prisma.HostelInclude;

const managedHostelInclude = {
	rooms: {
		where: { isActive: true },
		orderBy: [{ floor: "asc" }, { roomNumber: "asc" }],
		include: {
			seats: { orderBy: { label: "asc" } },
		},
	},
} satisfies Prisma.HostelInclude;

const adminHostelInclude = {
	...managedHostelInclude,
	manager: { select: managerPublicSelect },
	reviews: { select: { rating: true } },
} satisfies Prisma.HostelInclude;

type PublicHostel = Prisma.HostelGetPayload<{
	include: typeof publicHostelInclude;
}>;
type ManagedHostel = Prisma.HostelGetPayload<{
	include: typeof managedHostelInclude;
}>;
type AdminHostel = Prisma.HostelGetPayload<{
	include: typeof adminHostelInclude;
}>;

const formatPublicHostel = (hostel: PublicHostel) => {
	const { reviews, _count, ...rest } = hostel;
	const reviewCount = reviews.length;
	const averageRating =
		reviewCount === 0
			? 0
			: Math.round(
					(reviews.reduce((sum, review) => sum + review.rating, 0) /
						reviewCount) *
						10,
				) / 10;

	return {
		...rest,
		roomCount: _count.rooms,
		reviewCount,
		averageRating,
	};
};

const getSeatCounts = (hostel: ManagedHostel | AdminHostel) => {
	const seats = hostel.rooms.flatMap((room) => room.seats);
	return {
		roomCount: hostel.rooms.length,
		totalSeats: seats.length,
		availableSeats: seats.filter((seat) => seat.status === "AVAILABLE").length,
		reservedSeats: seats.filter((seat) => seat.status === "RESERVED").length,
		occupiedSeats: seats.filter((seat) => seat.status === "OCCUPIED").length,
		maintenanceSeats: seats.filter((seat) => seat.status === "MAINTENANCE")
			.length,
	};
};

const formatManagedHostel = (hostel: ManagedHostel) => {
	return {
		...hostel,
		...getSeatCounts(hostel),
	};
};

const formatAdminHostel = (hostel: AdminHostel) => {
	const { reviews, ...rest } = hostel;
	const reviewCount = reviews.length;
	const averageRating =
		reviewCount === 0
			? 0
			: Math.round(
					(reviews.reduce((sum, review) => sum + review.rating, 0) /
						reviewCount) *
						10,
				) / 10;

	return {
		...rest,
		...getSeatCounts(hostel),
		reviewCount,
		averageRating,
	};
};

const assertCanManageHostel = (
	user: IRequestUser,
	hostel: { managerId: string },
) => {
	if (user.role !== Role.ADMIN && hostel.managerId !== user.userId) {
		throw new AppError(
			httpStatus.FORBIDDEN,
			"You can only modify hostels that belong to you.",
		);
	}
};

const findUniqueHostelSlug = async (base: string) => {
	let slug = base;
	let suffix = 2;

	while (
		await prisma.hostel.findUnique({
			where: { slug },
			select: { id: true },
		})
	) {
		slug = `${base}-${suffix}`;
		suffix += 1;
	}

	return slug;
};

const listHostels = async (query: IHostelListQuery) => {
	const { page, limit, skip, take } = getPagination(query, 12, 50);

	const where: Prisma.HostelWhereInput = {
		approvalStatus: ApprovalStatus.APPROVED,
		isActive: true,
	};

	if (query.search) {
		where.OR = [
			{ name: { contains: query.search, mode: "insensitive" } },
			{ area: { contains: query.search, mode: "insensitive" } },
			{ city: { contains: query.search, mode: "insensitive" } },
		];
	}

	if (query.city) {
		where.city = { contains: query.city, mode: "insensitive" };
	}

	if (query.genderType) {
		where.genderType = query.genderType;
	}

	if (query.minPrice !== undefined || query.maxPrice !== undefined) {
		where.startingPrice = {
			...(query.minPrice !== undefined ? { gte: query.minPrice } : {}),
			...(query.maxPrice !== undefined ? { lte: query.maxPrice } : {}),
		};
	}

	if (query.amenities && query.amenities.length > 0) {
		where.amenities = { hasEvery: query.amenities };
	}

	const orderByMap: Record<
		IHostelListQuery["sort"],
		Prisma.HostelOrderByWithRelationInput[]
	> = {
		newest: [{ createdAt: "desc" }],
		price_asc: [{ startingPrice: "asc" }, { createdAt: "desc" }],
		price_desc: [{ startingPrice: "desc" }, { createdAt: "desc" }],
		name: [{ name: "asc" }],
	};

	const [hostels, total] = await Promise.all([
		prisma.hostel.findMany({
			where,
			include: publicHostelInclude,
			orderBy: orderByMap[query.sort],
			skip,
			take,
		}),
		prisma.hostel.count({ where }),
	]);

	return {
		data: hostels.map(formatPublicHostel),
		meta: buildMeta(page, limit, total),
	};
};

const getFeaturedHostels = async () => {
	const hostels = await prisma.hostel.findMany({
		where: {
			approvalStatus: ApprovalStatus.APPROVED,
			isActive: true,
			isFeatured: true,
		},
		include: publicHostelInclude,
		orderBy: { createdAt: "desc" },
		take: 6,
	});

	return hostels.map(formatPublicHostel);
};

const getHostelDetails = async (hostelId: string) => {
	await expireOverdueBookings();

	const hostel = await prisma.hostel.findFirst({
		where: {
			id: hostelId,
			approvalStatus: ApprovalStatus.APPROVED,
			isActive: true,
		},
		include: {
			manager: { select: managerPublicSelect },
			rooms: {
				where: { isActive: true },
				orderBy: [{ floor: "asc" }, { roomNumber: "asc" }],
				include: {
					seats: { orderBy: { label: "asc" } },
				},
			},
			reviews: {
				orderBy: { createdAt: "desc" },
				include: {
					student: {
						select: { id: true, name: true, avatar: true },
					},
				},
			},
		},
	});

	if (!hostel) {
		throw new AppError(httpStatus.NOT_FOUND, "Hostel not found.");
	}

	const reviewCount = hostel.reviews.length;
	const averageRating =
		reviewCount === 0
			? 0
			: Math.round(
					(hostel.reviews.reduce((sum, review) => sum + review.rating, 0) /
						reviewCount) *
						10,
				) / 10;

	return {
		...hostel,
		reviewCount,
		averageRating,
	};
};

const createHostel = async (
	user: IRequestUser,
	payload: ICreateHostelPayload,
) => {
	const baseSlug = slugify(`${payload.name}-${payload.area}-${payload.city}`);
	const approvalStatus =
		user.role === Role.ADMIN ? ApprovalStatus.APPROVED : ApprovalStatus.PENDING;

	for (let attempt = 0; attempt < 3; attempt += 1) {
		const slug =
			attempt === 0
				? await findUniqueHostelSlug(baseSlug)
				: `${baseSlug}-${Date.now().toString(36)}`;

		try {
			return await prisma.hostel.create({
				data: {
					managerId: user.userId,
					name: payload.name,
					slug,
					description: payload.description,
					address: payload.address,
					city: payload.city,
					area: payload.area,
					genderType: payload.genderType,
					admissionFee: payload.admissionFee,
					images: payload.images,
					amenities: payload.amenities,
					rules: payload.rules,
					approvalStatus,
				},
				include: { manager: { select: managerPublicSelect } },
			});
		} catch (error) {
			const isSlugRace =
				error instanceof Prisma.PrismaClientKnownRequestError &&
				error.code === "P2002";
			if (!isSlugRace || attempt === 2) throw error;
		}
	}

	throw new AppError(
		httpStatus.CONFLICT,
		"Could not generate a unique slug for this hostel. Please try again.",
	);
};

const getMyHostels = async (user: IRequestUser) => {
	await expireOverdueBookings();

	const hostels = await prisma.hostel.findMany({
		where: { managerId: user.userId, isActive: true },
		include: managedHostelInclude,
		orderBy: { createdAt: "desc" },
	});

	return hostels.map(formatManagedHostel);
};

const updateHostel = async (
	user: IRequestUser,
	hostelId: string,
	payload: IUpdateHostelPayload,
) => {
	const hostel = await prisma.hostel.findUnique({
		where: { id: hostelId },
		select: { id: true, managerId: true },
	});

	if (!hostel) {
		throw new AppError(httpStatus.NOT_FOUND, "Hostel not found.");
	}

	assertCanManageHostel(user, hostel);

	// Explicit whitelist: approvalStatus, isFeatured, isActive and startingPrice
	// are not editable through the manager endpoint.
	const data: Prisma.HostelUpdateInput = {};
	if (payload.name !== undefined) data.name = payload.name;
	if (payload.description !== undefined) data.description = payload.description;
	if (payload.address !== undefined) data.address = payload.address;
	if (payload.city !== undefined) data.city = payload.city;
	if (payload.area !== undefined) data.area = payload.area;
	if (payload.genderType !== undefined) data.genderType = payload.genderType;
	if (payload.admissionFee !== undefined)
		data.admissionFee = payload.admissionFee;
	if (payload.images !== undefined) data.images = payload.images;
	if (payload.amenities !== undefined) data.amenities = payload.amenities;
	if (payload.rules !== undefined) data.rules = payload.rules;

	if (Object.keys(data).length === 0) {
		throw new AppError(
			httpStatus.BAD_REQUEST,
			"At least one hostel field must be provided.",
		);
	}

	const updatedHostel = await prisma.hostel.update({
		where: { id: hostelId },
		data,
		include: { manager: { select: managerPublicSelect } },
	});

	return updatedHostel;
};

const deleteHostel = async (user: IRequestUser, hostelId: string) => {
	await expireOverdueBookings();

	const hostel = await prisma.hostel.findUnique({
		where: { id: hostelId },
		select: { id: true, managerId: true },
	});

	if (!hostel) {
		throw new AppError(httpStatus.NOT_FOUND, "Hostel not found.");
	}

	assertCanManageHostel(user, hostel);

	return prisma.$transaction(async (tx) => {
		const activeBookingCount = await tx.booking.count({
			where: {
				status: { in: [BookingStatus.APPROVED, BookingStatus.PAID] },
				seat: { room: { hostelId } },
			},
		});

		if (activeBookingCount > 0) {
			throw new AppError(
				httpStatus.CONFLICT,
				"This hostel has active bookings (approved or paid) and cannot be deleted.",
			);
		}

		const anyBookingCount = await tx.booking.count({
			where: { seat: { room: { hostelId } } },
		});

		if (anyBookingCount === 0) {
			await tx.hostel.delete({ where: { id: hostelId } });
			return { deleted: true, archived: false };
		}

		// Booking history must survive, and Booking.seatId is ON DELETE RESTRICT.
		// Archive the hostel instead of destroying financial history.
		await tx.booking.updateMany({
			where: {
				status: BookingStatus.PENDING,
				seat: { room: { hostelId } },
			},
			data: {
				status: BookingStatus.CANCELLED,
				rejectionReason:
					"Hostel was removed before the application was approved.",
			},
		});

		await tx.hostel.update({
			where: { id: hostelId },
			data: { isActive: false, isFeatured: false },
		});

		return { deleted: true, archived: true };
	});
};

const adminListHostels = async (query: IAdminHostelListQuery) => {
	const { page, limit, skip, take } = getPagination(query, 20, 100);

	const where: Prisma.HostelWhereInput = {};

	if (query.search) {
		where.OR = [
			{ name: { contains: query.search, mode: "insensitive" } },
			{ area: { contains: query.search, mode: "insensitive" } },
			{ city: { contains: query.search, mode: "insensitive" } },
			{
				manager: {
					name: { contains: query.search, mode: "insensitive" },
				},
			},
		];
	}

	if (query.approvalStatus) {
		where.approvalStatus = query.approvalStatus;
	}

	if (query.isActive !== undefined) {
		where.isActive = query.isActive;
	}

	const [hostels, total] = await Promise.all([
		prisma.hostel.findMany({
			where,
			include: adminHostelInclude,
			orderBy: { createdAt: "desc" },
			skip,
			take,
		}),
		prisma.hostel.count({ where }),
	]);

	return {
		data: hostels.map(formatAdminHostel),
		meta: buildMeta(page, limit, total),
	};
};

const adminUpdateHostel = async (
	hostelId: string,
	payload: IAdminUpdateHostelPayload,
) => {
	const hostel = await prisma.hostel.findUnique({
		where: { id: hostelId },
		select: { id: true },
	});

	if (!hostel) {
		throw new AppError(httpStatus.NOT_FOUND, "Hostel not found.");
	}

	const data: Prisma.HostelUpdateInput = {};
	if (payload.approvalStatus !== undefined) {
		data.approvalStatus = payload.approvalStatus;
	}
	if (payload.isFeatured !== undefined) {
		data.isFeatured = payload.isFeatured;
	}
	if (payload.isActive !== undefined) {
		data.isActive = payload.isActive;
	}

	if (Object.keys(data).length === 0) {
		throw new AppError(
			httpStatus.BAD_REQUEST,
			"Provide at least one of approvalStatus, isFeatured, or isActive.",
		);
	}

	const updatedHostel = await prisma.hostel.update({
		where: { id: hostelId },
		data,
		include: { manager: { select: managerPublicSelect } },
	});

	return updatedHostel;
};

export const HostelService = {
	listHostels,
	getFeaturedHostels,
	getHostelDetails,
	createHostel,
	getMyHostels,
	updateHostel,
	deleteHostel,
	adminListHostels,
	adminUpdateHostel,
};
