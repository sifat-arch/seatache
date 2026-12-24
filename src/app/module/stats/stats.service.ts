import httpStatus from "http-status";
import {
	BookingStatus,
	PaymentStatus,
	Role,
	SeatStatus,
} from "../../../generated/prisma/enums.js";
import type { Prisma } from "../../../generated/prisma/client.js";
import { prisma } from "../../lib/prisma.js";
import { AppError } from "../../utils/AppError.js";
import type { IRequestUser } from "../auth/auth.interface.js";

const bookingStatusCounts = async (where: Prisma.BookingWhereInput) => {
	const groups = await prisma.booking.groupBy({
		by: ["status"],
		where,
		_count: { _all: true },
	});

	const counts = Object.fromEntries(
		Object.values(BookingStatus).map((status) => [status, 0]),
	) as Record<BookingStatus, number>;

	for (const group of groups) {
		counts[group.status] = group._count._all;
	}

	return counts;
};

const seatStatusCounts = async (where: Prisma.SeatWhereInput) => {
	const groups = await prisma.seat.groupBy({
		by: ["status"],
		where,
		_count: { _all: true },
	});

	const counts = Object.fromEntries(
		Object.values(SeatStatus).map((status) => [status, 0]),
	) as Record<SeatStatus, number>;

	for (const group of groups) {
		counts[group.status] = group._count._all;
	}

	return counts;
};

const monthKey = (date: Date) =>
	`${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;

const getLastMonths = (count = 6) => {
	const now = new Date();
	const months: { key: string; label: string }[] = [];

	for (let index = count - 1; index >= 0; index -= 1) {
		const date = new Date(
			Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - index, 1),
		);
		months.push({
			key: monthKey(date),
			label: date.toLocaleString("en-US", {
				month: "short",
				year: "numeric",
				timeZone: "UTC",
			}),
		});
	}

	return months;
};

const getMonthWindowStart = (count = 6) => {
	const now = new Date();
	return new Date(
		Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (count - 1), 1),
	);
};

type MonthlyPayment = {
	amount: Prisma.Decimal;
	paidAt: Date | null;
	createdAt: Date;
};

const buildMonthlyChart = (
	payments: MonthlyPayment[],
	bookings: { createdAt: Date }[],
) => {
	const months = getLastMonths(6);

	const earningsByMonth = new Map(months.map((month) => [month.key, 0]));
	const bookingsByMonth = new Map(months.map((month) => [month.key, 0]));

	for (const payment of payments) {
		const date = payment.paidAt ?? payment.createdAt;
		const key = monthKey(date);
		if (earningsByMonth.has(key)) {
			earningsByMonth.set(
				key,
				(earningsByMonth.get(key) ?? 0) + Number(payment.amount),
			);
		}
	}

	for (const booking of bookings) {
		const key = monthKey(booking.createdAt);
		if (bookingsByMonth.has(key)) {
			bookingsByMonth.set(key, (bookingsByMonth.get(key) ?? 0) + 1);
		}
	}

	return months.map((month) => ({
		month: month.key,
		label: month.label,
		earnings: Number((earningsByMonth.get(month.key) ?? 0).toFixed(2)),
		bookings: bookingsByMonth.get(month.key) ?? 0,
	}));
};

const activeBookingInclude = {
	student: {
		select: {
			id: true,
			name: true,
			email: true,
			phone: true,
			university: true,
			avatar: true,
		},
	},
	seat: {
		select: {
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
							manager: {
								select: { id: true, name: true, phone: true, avatar: true },
							},
						},
					},
				},
			},
		},
	},
	payments: { orderBy: { createdAt: "desc" as const }, take: 3 },
} satisfies Prisma.BookingInclude;

const recentBookingInclude = {
	student: { select: { id: true, name: true, email: true } },
	seat: {
		select: {
			id: true,
			label: true,
			room: {
				select: {
					id: true,
					roomNumber: true,
					hostel: { select: { id: true, name: true, city: true } },
				},
			},
		},
	},
} satisfies Prisma.BookingInclude;

const recentPaymentInclude = {
	booking: {
		select: {
			id: true,
			student: { select: { id: true, name: true, email: true } },
			seat: {
				select: {
					label: true,
					room: {
						select: {
							roomNumber: true,
							hostel: { select: { id: true, name: true } },
						},
					},
				},
			},
		},
	},
} satisfies Prisma.PaymentInclude;

const getStudentStats = async (user: IRequestUser) => {
	const activeStatuses = [
		BookingStatus.PENDING,
		BookingStatus.APPROVED,
		BookingStatus.PAID,
	];

	const [
		activeBooking,
		totalBookings,
		totalApplications,
		pendingApplications,
		paidAggregate,
		bookingsByStatus,
		recentBookings,
	] = await Promise.all([
		prisma.booking.findFirst({
			where: {
				studentId: user.userId,
				status: { in: activeStatuses },
			},
			include: activeBookingInclude,
			orderBy: { createdAt: "desc" },
		}),
		prisma.booking.count({ where: { studentId: user.userId } }),
		prisma.booking.count({
			where: {
				studentId: user.userId,
				status: { not: BookingStatus.CANCELLED },
			},
		}),
		prisma.booking.count({
			where: {
				studentId: user.userId,
				status: BookingStatus.PENDING,
			},
		}),
		prisma.payment.aggregate({
			where: {
				status: PaymentStatus.SUCCEEDED,
				booking: { studentId: user.userId },
			},
			_sum: { amount: true },
		}),
		bookingStatusCounts({ studentId: user.userId }),
		prisma.booking.findMany({
			where: { studentId: user.userId },
			include: recentBookingInclude,
			orderBy: { createdAt: "desc" },
			take: 5,
		}),
	]);

	return {
		activeBooking,
		totalBookings,
		totalApplications,
		pendingApplications,
		totalPaid: Number(paidAggregate._sum.amount ?? 0),
		bookingsByStatus,
		recentBookings,
	};
};

const getManagerStats = async (user: IRequestUser) => {
	const managerBookingWhere: Prisma.BookingWhereInput = {
		seat: { room: { hostel: { managerId: user.userId } } },
	};
	const managerPaymentWhere: Prisma.PaymentWhereInput = {
		booking: { seat: { room: { hostel: { managerId: user.userId } } } },
	};
	const monthStart = getMonthWindowStart(6);

	const [
		myHostels,
		totalRooms,
		seatCounts,
		pendingApplications,
		paidAggregate,
		bookingsByStatus,
		recentBookings,
		monthlyPayments,
		monthlyBookings,
	] = await Promise.all([
		prisma.hostel.findMany({
			where: { managerId: user.userId },
			select: {
				id: true,
				name: true,
				city: true,
				area: true,
				approvalStatus: true,
				isActive: true,
				isFeatured: true,
			},
			orderBy: { createdAt: "desc" },
		}),
		prisma.room.count({
			where: { hostel: { managerId: user.userId }, isActive: true },
		}),
		seatStatusCounts({
			room: { hostel: { managerId: user.userId }, isActive: true },
		}),
		prisma.booking.count({
			where: {
				...managerBookingWhere,
				status: BookingStatus.PENDING,
			},
		}),
		prisma.payment.aggregate({
			where: {
				...managerPaymentWhere,
				status: PaymentStatus.SUCCEEDED,
			},
			_sum: { amount: true },
		}),
		bookingStatusCounts(managerBookingWhere),
		prisma.booking.findMany({
			where: managerBookingWhere,
			include: recentBookingInclude,
			orderBy: { createdAt: "desc" },
			take: 5,
		}),
		prisma.payment.findMany({
			where: {
				...managerPaymentWhere,
				status: PaymentStatus.SUCCEEDED,
				OR: [
					{ paidAt: { gte: monthStart } },
					{ paidAt: null, createdAt: { gte: monthStart } },
				],
			},
			select: { amount: true, paidAt: true, createdAt: true },
		}),
		prisma.booking.findMany({
			where: {
				...managerBookingWhere,
				createdAt: { gte: monthStart },
			},
			select: { createdAt: true },
		}),
	]);

	const totalSeats = Object.values(seatCounts).reduce(
		(sum, count) => sum + count,
		0,
	);

	return {
		myHostels,
		totalHostels: myHostels.length,
		totalRooms,
		totalSeats,
		availableSeats: seatCounts.AVAILABLE,
		reservedSeats: seatCounts.RESERVED,
		occupiedSeats: seatCounts.OCCUPIED,
		maintenanceSeats: seatCounts.MAINTENANCE,
		pendingApplications,
		totalEarnings: Number(paidAggregate._sum.amount ?? 0),
		bookingsByStatus,
		chart: buildMonthlyChart(monthlyPayments, monthlyBookings),
		recentBookings,
	};
};

const getAdminStats = async () => {
	const monthStart = getMonthWindowStart(6);

	const [
		totalUsers,
		students,
		managers,
		admins,
		totalHostels,
		pendingHostels,
		totalRooms,
		totalSeats,
		bookingsByStatus,
		totalBookings,
		totalPayments,
		paidAggregate,
		recentBookings,
		recentPayments,
		monthlyPayments,
		monthlyBookings,
	] = await Promise.all([
		prisma.user.count(),
		prisma.user.count({ where: { role: Role.STUDENT } }),
		prisma.user.count({ where: { role: Role.MANAGER } }),
		prisma.user.count({ where: { role: Role.ADMIN } }),
		prisma.hostel.count(),
		prisma.hostel.count({ where: { approvalStatus: "PENDING" } }),
		prisma.room.count(),
		prisma.seat.count(),
		bookingStatusCounts({}),
		prisma.booking.count(),
		prisma.payment.count(),
		prisma.payment.aggregate({
			where: { status: PaymentStatus.SUCCEEDED },
			_sum: { amount: true },
		}),
		prisma.booking.findMany({
			include: recentBookingInclude,
			orderBy: { createdAt: "desc" },
			take: 5,
		}),
		prisma.payment.findMany({
			include: recentPaymentInclude,
			orderBy: { createdAt: "desc" },
			take: 5,
		}),
		prisma.payment.findMany({
			where: {
				status: PaymentStatus.SUCCEEDED,
				OR: [
					{ paidAt: { gte: monthStart } },
					{ paidAt: null, createdAt: { gte: monthStart } },
				],
			},
			select: { amount: true, paidAt: true, createdAt: true },
		}),
		prisma.booking.findMany({
			where: { createdAt: { gte: monthStart } },
			select: { createdAt: true },
		}),
	]);

	return {
		totalUsers,
		students,
		managers,
		admins,
		totalHostels,
		pendingHostels,
		totalRooms,
		totalSeats,
		totalBookings,
		totalPayments,
		totalRevenue: Number(paidAggregate._sum.amount ?? 0),
		bookingsByStatus,
		chart: buildMonthlyChart(monthlyPayments, monthlyBookings),
		recentBookings,
		recentPayments,
	};
};

const getStats = async (role: Role, user: IRequestUser) => {
	switch (role) {
		case Role.STUDENT:
			return getStudentStats(user);
		case Role.MANAGER:
			return getManagerStats(user);
		case Role.ADMIN:
			return getAdminStats();
		default:
			throw new AppError(httpStatus.FORBIDDEN, "Unknown role.");
	}
};

export const StatsService = {
	getStudentStats,
	getManagerStats,
	getAdminStats,
	getStats,
};
