import httpStatus from "http-status";
import { BookingStatus, SeatStatus } from "../../../generated/prisma/enums.js";
import { Prisma } from "../../../generated/prisma/client.js";
import { prisma } from "../../lib/prisma.js";
import { AppError } from "../../utils/AppError.js";
import { assertCanManageHostel } from "../../utils/ownership.js";
import type { IRequestUser } from "../auth/auth.interface.js";
import {
	expireOverdueBookings,
	lockSeatRow,
} from "../booking/booking.lifecycle.js";

export interface IUpdateSeatPayload {
	label?: string;
	status?: typeof SeatStatus.AVAILABLE | typeof SeatStatus.MAINTENANCE;
}

const updateSeat = async (
	user: IRequestUser,
	seatId: string,
	payload: IUpdateSeatPayload,
) => {
	// Expired approvals release their RESERVED seat before we inspect it.
	await expireOverdueBookings();

	const seat = await prisma.seat.findUnique({
		where: { id: seatId },
		select: {
			id: true,
			label: true,
			status: true,
			roomId: true,
			room: {
				select: {
					id: true,
					roomNumber: true,
					isActive: true,
					hostelId: true,
					hostel: { select: { id: true, managerId: true } },
				},
			},
		},
	});

	if (!seat?.room.isActive) {
		throw new AppError(httpStatus.NOT_FOUND, "Seat not found.");
	}

	assertCanManageHostel(user, seat.room.hostel, "seats");

	return prisma.$transaction(async (tx) => {
		// Same lock order as booking approve/cancel/payment: seat first.
		await lockSeatRow(tx, seatId);

		const currentSeat = await tx.seat.findUnique({
			where: { id: seatId },
			select: { id: true, label: true, status: true, roomId: true },
		});

		if (!currentSeat) {
			throw new AppError(httpStatus.NOT_FOUND, "Seat not found.");
		}

		const data: Prisma.SeatUpdateInput = {};

		if (payload.label !== undefined && payload.label !== currentSeat.label) {
			const duplicateLabel = await tx.seat.findFirst({
				where: {
					roomId: currentSeat.roomId,
					label: payload.label,
					id: { not: seatId },
				},
				select: { id: true },
			});

			if (duplicateLabel) {
				throw new AppError(
					httpStatus.CONFLICT,
					`Seat label "${payload.label}" already exists in this room.`,
				);
			}

			data.label = payload.label;
		}

		if (payload.status !== undefined && payload.status !== currentSeat.status) {
			const blockingBookings = await tx.booking.count({
				where: {
					seatId,
					status: {
						in: [
							BookingStatus.PENDING,
							BookingStatus.APPROVED,
							BookingStatus.PAID,
						],
					},
				},
			});

			if (blockingBookings > 0) {
				throw new AppError(
					httpStatus.CONFLICT,
					"This seat has an active booking or pending application and cannot be changed.",
				);
			}

			if (payload.status === SeatStatus.MAINTENANCE) {
				if (currentSeat.status !== SeatStatus.AVAILABLE) {
					throw new AppError(
						httpStatus.CONFLICT,
						"Only an available seat can be put into maintenance.",
					);
				}
				data.status = SeatStatus.MAINTENANCE;
			} else if (payload.status === SeatStatus.AVAILABLE) {
				if (currentSeat.status !== SeatStatus.MAINTENANCE) {
					throw new AppError(
						httpStatus.CONFLICT,
						"Only a seat in maintenance can be made available again.",
					);
				}
				data.status = SeatStatus.AVAILABLE;
			}
		}

		if (Object.keys(data).length === 0) {
			return tx.seat.findUniqueOrThrow({
				where: { id: seatId },
				include: {
					room: {
						select: { id: true, roomNumber: true, hostelId: true },
					},
				},
			});
		}

		try {
			return await tx.seat.update({
				where: { id: seatId },
				data,
				include: {
					room: {
						select: { id: true, roomNumber: true, hostelId: true },
					},
				},
			});
		} catch (error) {
			if (
				error instanceof Prisma.PrismaClientKnownRequestError &&
				error.code === "P2002"
			) {
				throw new AppError(
					httpStatus.CONFLICT,
					`Seat label "${payload.label}" already exists in this room.`,
				);
			}
			throw error;
		}
	});
};

export const SeatService = {
	updateSeat,
};
