import { addMonths } from "date-fns";
import httpStatus from "http-status";
import {
	ApprovalStatus,
	BookingStatus,
	PaymentStatus,
	Role,
	SeatStatus,
} from "../../../generated/prisma/enums.js";
import { Prisma } from "../../../generated/prisma/client.js";
import { prisma } from "../../lib/prisma.js";
import { AppError } from "../../utils/AppError.js";
import { buildMeta, getPagination } from "../../utils/pagination.js";
import type { IRequestUser } from "../auth/auth.interface.js";
import {
	expireOverdueBookings,
	lockBookingRow,
	lockSeatRow,
} from "./booking.lifecycle.js";
import type {
	IBookingListQuery,
	ICreateBookingPayload,
	IRejectBookingPayload,
	IUpdateBookingPayload,
} from "./booking.interface.js";

const ACTIVE_BOOKING_STATUSES = [
	BookingStatus.PENDING,
	BookingStatus.APPROVED,
	BookingStatus.PAID,
];

const PAYMENT_DEADLINE_MS = 24 * 60 * 60 * 1000;
const AUTO_REJECTION_REASON = "Seat booked by another student";

const studentPublicSelect = {
	id: true,
	name: true,
	email: true,
	phone: true,
	university: true,
	avatar: true,
} satisfies Prisma.UserSelect;

const bookingSeatSelect = {
	id: true,
	label: true,
	status: true,
	room: {
		select: {
			id: true,
			roomNumber: true,
			floor: true,
			type: true,
			monthlyRent: true,
			hostelId: true,
			hostel: {
				select: {
					id: true,
					name: true,
					slug: true,
					city: true,
					area: true,
					address: true,
					managerId: true,
					manager: {
						select: { id: true, name: true, phone: true, avatar: true },
					},
				},
			},
		},
	},
} satisfies Prisma.SeatSelect;

const bookingListInclude = {
	student: { select: studentPublicSelect },
	seat: { select: bookingSeatSelect },
	reviewedBy: { select: { id: true, name: true, role: true } },
} satisfies Prisma.BookingInclude;

const bookingDetailInclude = {
	...bookingListInclude,
	payments: { orderBy: { createdAt: "desc" as const } },
} satisfies Prisma.BookingInclude;

type BookingWithHostel = {
	seat: { room: { hostel: { managerId: string } } };
};

type ViewableBooking = BookingWithHostel & { studentId: string };

const assertCanManageBooking = (
	user: IRequestUser,
	booking: BookingWithHostel,
) => {
	const ownsBooking =
		user.role === Role.MANAGER &&
		booking.seat.room.hostel.managerId === user.userId;

	if (user.role !== Role.ADMIN && !ownsBooking) {
		throw new AppError(
			httpStatus.FORBIDDEN,
			"You can only manage bookings for your own hostels.",
		);
	}
};

const assertCanViewBooking = (user: IRequestUser, booking: ViewableBooking) => {
	if (user.role === Role.ADMIN) return;
	if (user.role === Role.STUDENT && booking.studentId === user.userId) return;
	if (
		user.role === Role.MANAGER &&
		booking.seat.room.hostel.managerId === user.userId
	) {
		return;
	}

	throw new AppError(
		httpStatus.FORBIDDEN,
		"You do not have permission to view this booking.",
	);
};

const assertOwnBooking = (
	user: IRequestUser,
	booking: { studentId: string },
) => {
	if (booking.studentId !== user.userId) {
		throw new AppError(
			httpStatus.FORBIDDEN,
			"You can only manage your own bookings.",
		);
	}
};

const createBooking = async (
	user: IRequestUser,
	payload: ICreateBookingPayload,
) => {
	// Release seats whose 24-hour window has passed before checking availability.
	await expireOverdueBookings();

	try {
		return await prisma.$transaction(async (tx) => {
			// Lock the seat row so a concurrent approval cannot reserve it between
			// our availability check and the insert.
			await lockSeatRow(tx, payload.seatId);

			const seat = await tx.seat.findUnique({
				where: { id: payload.seatId },
				select: {
					id: true,
					label: true,
					status: true,
					room: {
						select: {
							id: true,
							isActive: true,
							monthlyRent: true,
							hostel: {
								select: {
									id: true,
									admissionFee: true,
									approvalStatus: true,
									isActive: true,
								},
							},
						},
					},
				},
			});

			if (!seat) {
				throw new AppError(httpStatus.NOT_FOUND, "Seat not found.");
			}

			if (
				seat.room.hostel.approvalStatus !== ApprovalStatus.APPROVED ||
				!seat.room.hostel.isActive
			) {
				throw new AppError(
					httpStatus.CONFLICT,
					"This hostel is not currently accepting applications.",
				);
			}

			if (!seat.room.isActive) {
				throw new AppError(
					httpStatus.CONFLICT,
					"This room is not currently accepting applications.",
				);
			}

			if (seat.status !== SeatStatus.AVAILABLE) {
				throw new AppError(
					httpStatus.CONFLICT,
					`Seat ${seat.label} is not available for booking.`,
				);
			}

			const existingActiveBooking = await tx.booking.findFirst({
				where: {
					studentId: user.userId,
					status: { in: ACTIVE_BOOKING_STATUSES },
				},
				select: { id: true, status: true },
			});

			if (existingActiveBooking) {
				throw new AppError(
					httpStatus.CONFLICT,
					"You already have an active booking. Cancel it or wait until it is completed before applying for another seat.",
				);
			}

			const endDate = addMonths(payload.moveInDate, payload.durationMonths);
			const totalAmount = new Prisma.Decimal(seat.room.monthlyRent).plus(
				seat.room.hostel.admissionFee,
			);

			return tx.booking.create({
				data: {
					studentId: user.userId,
					seatId: seat.id,
					status: BookingStatus.PENDING,
					paymentStatus: PaymentStatus.UNPAID,
					moveInDate: payload.moveInDate,
					durationMonths: payload.durationMonths,
					endDate,
					note: payload.note ?? null,
					monthlyRentSnapshot: seat.room.monthlyRent,
					admissionFeeSnapshot: seat.room.hostel.admissionFee,
					totalAmount,
				},
				include: bookingDetailInclude,
			});
		});
	} catch (error) {
		if (
			error instanceof Prisma.PrismaClientKnownRequestError &&
			error.code === "P2002"
		) {
			const activeBooking = await prisma.booking.findFirst({
				where: {
					studentId: user.userId,
					status: { in: ACTIVE_BOOKING_STATUSES },
				},
				select: { id: true },
			});

			if (activeBooking) {
				throw new AppError(
					httpStatus.CONFLICT,
					"You already have an active booking. Cancel it or wait until it is completed before applying for another seat.",
				);
			}

			throw new AppError(
				httpStatus.CONFLICT,
				"This seat was just booked by another student. Please choose another seat.",
			);
		}
		throw error;
	}
};

const getMyBookings = async (user: IRequestUser, query: IBookingListQuery) => {
	await expireOverdueBookings();

	const { page, limit, skip, take } = getPagination(query, 20, 100);
	const where: Prisma.BookingWhereInput = {
		studentId: user.userId,
		...(query.status ? { status: query.status } : {}),
	};

	const [bookings, total] = await Promise.all([
		prisma.booking.findMany({
			where,
			include: bookingListInclude,
			orderBy: { createdAt: "desc" },
			skip,
			take,
		}),
		prisma.booking.count({ where }),
	]);

	return {
		data: bookings,
		meta: buildMeta(page, limit, total),
	};
};

const getManagerBookings = async (
	user: IRequestUser,
	query: IBookingListQuery,
) => {
	await expireOverdueBookings();

	const { page, limit, skip, take } = getPagination(query, 20, 100);
	const where: Prisma.BookingWhereInput = {
		seat: { room: { hostel: { managerId: user.userId } } },
		...(query.status ? { status: query.status } : {}),
	};

	const [bookings, total] = await Promise.all([
		prisma.booking.findMany({
			where,
			include: bookingListInclude,
			orderBy: { createdAt: "desc" },
			skip,
			take,
		}),
		prisma.booking.count({ where }),
	]);

	return {
		data: bookings,
		meta: buildMeta(page, limit, total),
	};
};

const getAdminBookings = async (query: IBookingListQuery) => {
	await expireOverdueBookings();

	const { page, limit, skip, take } = getPagination(query, 20, 100);
	const where: Prisma.BookingWhereInput = query.status
		? { status: query.status }
		: {};

	const [bookings, total] = await Promise.all([
		prisma.booking.findMany({
			where,
			include: bookingListInclude,
			orderBy: { createdAt: "desc" },
			skip,
			take,
		}),
		prisma.booking.count({ where }),
	]);

	return {
		data: bookings,
		meta: buildMeta(page, limit, total),
	};
};

const getBookingById = async (user: IRequestUser, bookingId: string) => {
	await expireOverdueBookings();

	const booking = await prisma.booking.findUnique({
		where: { id: bookingId },
		include: bookingDetailInclude,
	});

	if (!booking) {
		throw new AppError(httpStatus.NOT_FOUND, "Booking not found.");
	}

	assertCanViewBooking(user, booking);

	return booking;
};

const updateBooking = async (
	user: IRequestUser,
	bookingId: string,
	payload: IUpdateBookingPayload,
) => {
	const initialBooking = await prisma.booking.findUnique({
		where: { id: bookingId },
		select: { id: true, studentId: true },
	});

	if (!initialBooking) {
		throw new AppError(httpStatus.NOT_FOUND, "Booking not found.");
	}

	assertOwnBooking(user, initialBooking);

	return prisma.$transaction(async (tx) => {
		await lockBookingRow(tx, bookingId);

		const booking = await tx.booking.findUnique({
			where: { id: bookingId },
			select: {
				id: true,
				studentId: true,
				status: true,
				durationMonths: true,
			},
		});

		if (!booking) {
			throw new AppError(httpStatus.NOT_FOUND, "Booking not found.");
		}

		assertOwnBooking(user, booking);

		if (booking.status !== BookingStatus.PENDING) {
			throw new AppError(
				httpStatus.BAD_REQUEST,
				`Only pending bookings can be edited. This booking is ${booking.status}.`,
			);
		}

		const data: Prisma.BookingUpdateInput = {};
		if (payload.moveInDate !== undefined) {
			data.moveInDate = payload.moveInDate;
			data.endDate = addMonths(payload.moveInDate, booking.durationMonths);
		}
		if (payload.note !== undefined) {
			data.note = payload.note;
		}

		if (Object.keys(data).length === 0) {
			throw new AppError(
				httpStatus.BAD_REQUEST,
				"Provide at least one of moveInDate or note to update.",
			);
		}

		return tx.booking.update({
			where: { id: bookingId },
			data,
			include: bookingDetailInclude,
		});
	});
};

const cancelBooking = async (user: IRequestUser, bookingId: string) => {
	await expireOverdueBookings();

	const initialBooking = await prisma.booking.findUnique({
		where: { id: bookingId },
		select: { id: true, studentId: true, seatId: true, status: true },
	});

	if (!initialBooking) {
		throw new AppError(httpStatus.NOT_FOUND, "Booking not found.");
	}

	assertOwnBooking(user, initialBooking);

	if (
		initialBooking.status !== BookingStatus.PENDING &&
		initialBooking.status !== BookingStatus.APPROVED
	) {
		throw new AppError(
			httpStatus.BAD_REQUEST,
			`Only pending or approved bookings can be cancelled. This booking is ${initialBooking.status}.`,
		);
	}

	return prisma.$transaction(async (tx) => {
		// Fixed lock order: seat first, then booking.
		await lockSeatRow(tx, initialBooking.seatId);
		await lockBookingRow(tx, bookingId);

		const booking = await tx.booking.findUnique({
			where: { id: bookingId },
			select: {
				id: true,
				studentId: true,
				seatId: true,
				status: true,
				paymentStatus: true,
			},
		});

		if (!booking) {
			throw new AppError(httpStatus.NOT_FOUND, "Booking not found.");
		}

		assertOwnBooking(user, booking);

		if (
			booking.status !== BookingStatus.PENDING &&
			booking.status !== BookingStatus.APPROVED
		) {
			throw new AppError(
				httpStatus.BAD_REQUEST,
				`Only pending or approved bookings can be cancelled. This booking is ${booking.status}.`,
			);
		}

		const wasApproved = booking.status === BookingStatus.APPROVED;

		if (wasApproved) {
			await tx.payment.updateMany({
				where: { bookingId, status: PaymentStatus.PENDING },
				data: { status: PaymentStatus.FAILED },
			});

			await tx.seat.updateMany({
				where: { id: booking.seatId, status: SeatStatus.RESERVED },
				data: { status: SeatStatus.AVAILABLE },
			});
		}

		return tx.booking.update({
			where: { id: bookingId },
			data: {
				status: BookingStatus.CANCELLED,
				paymentStatus:
					booking.paymentStatus === PaymentStatus.PENDING
						? PaymentStatus.FAILED
						: booking.paymentStatus,
			},
			include: bookingDetailInclude,
		});
	});
};

const approveBooking = async (user: IRequestUser, bookingId: string) => {
	await expireOverdueBookings();

	const initialBooking = await prisma.booking.findUnique({
		where: { id: bookingId },
		select: {
			id: true,
			seatId: true,
			seat: {
				select: {
					room: { select: { hostel: { select: { managerId: true } } } },
				},
			},
		},
	});

	if (!initialBooking) {
		throw new AppError(httpStatus.NOT_FOUND, "Booking not found.");
	}

	assertCanManageBooking(user, initialBooking);

	try {
		return await prisma.$transaction(async (tx) => {
			// Lock order: seat, then this booking. Any competing approval for the
			// same seat waits here and then sees the seat is no longer AVAILABLE.
			await lockSeatRow(tx, initialBooking.seatId);
			await lockBookingRow(tx, bookingId);

			const now = new Date();
			const booking = await tx.booking.findUnique({
				where: { id: bookingId },
				select: {
					id: true,
					seatId: true,
					status: true,
					rejectionReason: true,
					seat: {
						select: {
							id: true,
							label: true,
							status: true,
							room: {
								select: {
									hostelId: true,
									hostel: { select: { managerId: true } },
								},
							},
						},
					},
				},
			});

			if (!booking) {
				throw new AppError(httpStatus.NOT_FOUND, "Booking not found.");
			}

			assertCanManageBooking(user, booking);

			if (
				booking.status === BookingStatus.REJECTED &&
				booking.rejectionReason === AUTO_REJECTION_REASON
			) {
				// A concurrent manager approval already won this seat and
				// auto-rejected this application. Surface it as the documented
				// 409 conflict rather than a generic invalid transition.
				throw new AppError(
					httpStatus.CONFLICT,
					"This seat was just booked by another student.",
				);
			}

			if (booking.status !== BookingStatus.PENDING) {
				throw new AppError(
					httpStatus.BAD_REQUEST,
					`Only pending applications can be approved. This booking is ${booking.status}.`,
				);
			}

			if (booking.seat.status !== SeatStatus.AVAILABLE) {
				throw new AppError(
					httpStatus.CONFLICT,
					`Seat ${booking.seat.label} is not available for approval.`,
				);
			}

			const activeBookingOnSeat = await tx.booking.count({
				where: {
					seatId: booking.seatId,
					status: { in: [BookingStatus.APPROVED, BookingStatus.PAID] },
					id: { not: booking.id },
				},
			});

			if (activeBookingOnSeat > 0) {
				throw new AppError(
					httpStatus.CONFLICT,
					"This seat was just booked by another student.",
				);
			}

			const paymentDeadline = new Date(now.getTime() + PAYMENT_DEADLINE_MS);

			// All other pending applications for this seat are rejected atomically.
			await tx.booking.updateMany({
				where: {
					seatId: booking.seatId,
					status: BookingStatus.PENDING,
					id: { not: booking.id },
				},
				data: {
					status: BookingStatus.REJECTED,
					rejectionReason: AUTO_REJECTION_REASON,
					reviewedById: user.userId,
					reviewedAt: now,
				},
			});

			await tx.seat.update({
				where: { id: booking.seatId },
				data: { status: SeatStatus.RESERVED },
			});

			return tx.booking.update({
				where: { id: booking.id },
				data: {
					status: BookingStatus.APPROVED,
					paymentDeadline,
					reviewedById: user.userId,
					reviewedAt: now,
					rejectionReason: null,
				},
				include: bookingDetailInclude,
			});
		});
	} catch (error) {
		if (
			error instanceof Prisma.PrismaClientKnownRequestError &&
			error.code === "P2002"
		) {
			throw new AppError(
				httpStatus.CONFLICT,
				"This seat was just booked by another student.",
			);
		}
		throw error;
	}
};

const rejectBooking = async (
	user: IRequestUser,
	bookingId: string,
	payload: IRejectBookingPayload,
) => {
	const initialBooking = await prisma.booking.findUnique({
		where: { id: bookingId },
		select: {
			id: true,
			seat: {
				select: {
					room: { select: { hostel: { select: { managerId: true } } } },
				},
			},
		},
	});

	if (!initialBooking) {
		throw new AppError(httpStatus.NOT_FOUND, "Booking not found.");
	}

	assertCanManageBooking(user, initialBooking);

	return prisma.$transaction(async (tx) => {
		await lockBookingRow(tx, bookingId);

		const booking = await tx.booking.findUnique({
			where: { id: bookingId },
			select: {
				id: true,
				status: true,
				seat: {
					select: {
						room: { select: { hostel: { select: { managerId: true } } } },
					},
				},
			},
		});

		if (!booking) {
			throw new AppError(httpStatus.NOT_FOUND, "Booking not found.");
		}

		assertCanManageBooking(user, booking);

		if (booking.status !== BookingStatus.PENDING) {
			throw new AppError(
				httpStatus.BAD_REQUEST,
				`Only pending applications can be rejected. This booking is ${booking.status}.`,
			);
		}

		const now = new Date();

		// PENDING -> REJECTED never touches the seat: it stayed AVAILABLE.
		return tx.booking.update({
			where: { id: booking.id },
			data: {
				status: BookingStatus.REJECTED,
				rejectionReason: payload.reason,
				reviewedById: user.userId,
				reviewedAt: now,
			},
			include: bookingDetailInclude,
		});
	});
};

const completeBooking = async (user: IRequestUser, bookingId: string) => {
	const initialBooking = await prisma.booking.findUnique({
		where: { id: bookingId },
		select: {
			id: true,
			seatId: true,
			seat: {
				select: {
					room: { select: { hostel: { select: { managerId: true } } } },
				},
			},
		},
	});

	if (!initialBooking) {
		throw new AppError(httpStatus.NOT_FOUND, "Booking not found.");
	}

	assertCanManageBooking(user, initialBooking);

	return prisma.$transaction(async (tx) => {
		await lockSeatRow(tx, initialBooking.seatId);
		await lockBookingRow(tx, bookingId);

		const booking = await tx.booking.findUnique({
			where: { id: bookingId },
			select: {
				id: true,
				status: true,
				seatId: true,
				seat: {
					select: {
						room: { select: { hostel: { select: { managerId: true } } } },
					},
				},
			},
		});

		if (!booking) {
			throw new AppError(httpStatus.NOT_FOUND, "Booking not found.");
		}

		assertCanManageBooking(user, booking);

		if (booking.status !== BookingStatus.PAID) {
			throw new AppError(
				httpStatus.BAD_REQUEST,
				`Only paid bookings can be marked as completed. This booking is ${booking.status}.`,
			);
		}

		const now = new Date();

		// PAID -> COMPLETED frees the seat for the next student.
		await tx.seat.update({
			where: { id: booking.seatId },
			data: { status: SeatStatus.AVAILABLE },
		});

		return tx.booking.update({
			where: { id: booking.id },
			data: {
				status: BookingStatus.COMPLETED,
				reviewedById: user.userId,
				reviewedAt: now,
			},
			include: bookingDetailInclude,
		});
	});
};

export const BookingService = {
	createBooking,
	getMyBookings,
	getManagerBookings,
	getAdminBookings,
	getBookingById,
	updateBooking,
	cancelBooking,
	approveBooking,
	rejectBooking,
	completeBooking,
};
