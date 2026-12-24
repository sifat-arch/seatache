import httpStatus from "http-status";
import { BookingStatus } from "../../../generated/prisma/enums.js";
import { Prisma } from "../../../generated/prisma/client.js";
import { prisma } from "../../lib/prisma.js";
import { AppError } from "../../utils/AppError.js";
import { assertCanManageHostel } from "../../utils/ownership.js";
import { generateSeatLabels } from "../../utils/seatLabel.js";
import type { IRequestUser } from "../auth/auth.interface.js";
import {
	expireOverdueBookings,
	type TxClient,
} from "../booking/booking.lifecycle.js";
import type { ICreateRoomPayload, IUpdateRoomPayload } from "./room.interface.js";

const roomSeatsInclude = {
	seats: { orderBy: { label: "asc" as const } },
} satisfies Prisma.RoomInclude;

export const syncHostelStartingPrice = async (
	tx: TxClient,
	hostelId: string,
) => {
	const result = await tx.room.aggregate({
		where: { hostelId, isActive: true },
		_min: { monthlyRent: true },
	});

	const minimumRent = result._min.monthlyRent ?? new Prisma.Decimal(0);

	await tx.hostel.update({
		where: { id: hostelId },
		data: { startingPrice: minimumRent },
	});

	return minimumRent;
};

const createRoom = async (
	user: IRequestUser,
	hostelId: string,
	payload: ICreateRoomPayload,
) => {
	const hostel = await prisma.hostel.findUnique({
		where: { id: hostelId },
		select: { id: true, managerId: true },
	});

	if (!hostel) {
		throw new AppError(httpStatus.NOT_FOUND, "Hostel not found.");
	}

	assertCanManageHostel(user, hostel);

	const seatLabels = generateSeatLabels(payload.capacity);

	try {
		return await prisma.$transaction(async (tx) => {
			const room = await tx.room.create({
				data: {
					hostelId,
					roomNumber: payload.roomNumber,
					floor: payload.floor,
					type: payload.type,
					capacity: payload.capacity,
					monthlyRent: payload.monthlyRent,
					attachedBath: payload.attachedBath ?? false,
					balcony: payload.balcony ?? false,
					description: payload.description ?? null,
					seats: {
						create: seatLabels.map((label) => ({ label })),
					},
				},
				include: roomSeatsInclude,
			});

			// Creating a cheaper room can lower the hostel's startingPrice.
			await syncHostelStartingPrice(tx, hostelId);

			return room;
		});
	} catch (error) {
		if (
			error instanceof Prisma.PrismaClientKnownRequestError &&
			error.code === "P2002"
		) {
			throw new AppError(
				httpStatus.CONFLICT,
				`Room number "${payload.roomNumber}" already exists in this hostel.`,
			);
		}
		throw error;
	}
};

const updateRoom = async (
	user: IRequestUser,
	roomId: string,
	payload: IUpdateRoomPayload,
) => {
	const room = await prisma.room.findUnique({
		where: { id: roomId },
		select: {
			id: true,
			hostelId: true,
			isActive: true,
			hostel: { select: { id: true, managerId: true } },
		},
	});

	if (!room?.isActive) {
		throw new AppError(httpStatus.NOT_FOUND, "Room not found.");
	}

	assertCanManageHostel(user, room.hostel, "rooms");

	const data: Prisma.RoomUpdateInput = {};
	if (payload.roomNumber !== undefined) data.roomNumber = payload.roomNumber;
	if (payload.floor !== undefined) data.floor = payload.floor;
	if (payload.type !== undefined) data.type = payload.type;
	if (payload.monthlyRent !== undefined) data.monthlyRent = payload.monthlyRent;
	if (payload.attachedBath !== undefined)
		data.attachedBath = payload.attachedBath;
	if (payload.balcony !== undefined) data.balcony = payload.balcony;
	if (payload.description !== undefined) data.description = payload.description;

	if (Object.keys(data).length === 0) {
		throw new AppError(
			httpStatus.BAD_REQUEST,
			"At least one room field must be provided.",
		);
	}

	try {
		return await prisma.$transaction(async (tx) => {
			const updatedRoom = await tx.room.update({
				where: { id: roomId },
				data,
				include: roomSeatsInclude,
			});

			// FR-MGR-7: rent changes must refresh the hostel's startingPrice.
			await syncHostelStartingPrice(tx, room.hostelId);

			return updatedRoom;
		});
	} catch (error) {
		if (
			error instanceof Prisma.PrismaClientKnownRequestError &&
			error.code === "P2002"
		) {
			throw new AppError(
				httpStatus.CONFLICT,
				`Room number "${payload.roomNumber}" already exists in this hostel.`,
			);
		}
		throw error;
	}
};

const deleteRoom = async (user: IRequestUser, roomId: string) => {
	await expireOverdueBookings();

	const room = await prisma.room.findUnique({
		where: { id: roomId },
		select: {
			id: true,
			hostelId: true,
			isActive: true,
			hostel: { select: { id: true, managerId: true } },
		},
	});

	if (!room?.isActive) {
		throw new AppError(httpStatus.NOT_FOUND, "Room not found.");
	}

	assertCanManageHostel(user, room.hostel, "rooms");

	return prisma.$transaction(async (tx) => {
		const activeBookingCount = await tx.booking.count({
			where: {
				status: { in: [BookingStatus.APPROVED, BookingStatus.PAID] },
				seat: { roomId },
			},
		});

		if (activeBookingCount > 0) {
			throw new AppError(
				httpStatus.CONFLICT,
				"This room has active bookings (approved or paid) and cannot be deleted.",
			);
		}

		const anyBookingCount = await tx.booking.count({
			where: { seat: { roomId } },
		});

		if (anyBookingCount === 0) {
			await tx.room.delete({ where: { id: roomId } });
			await syncHostelStartingPrice(tx, room.hostelId);
			return { deleted: true, archived: false };
		}

		// Preserve booking/payment history: cancel pending applications and
		// archive the room (hidden from public details) instead of hard deleting.
		await tx.booking.updateMany({
			where: {
				status: BookingStatus.PENDING,
				seat: { roomId },
			},
			data: {
				status: BookingStatus.CANCELLED,
				rejectionReason:
					"Room was removed before the application was approved.",
			},
		});

		await tx.room.update({
			where: { id: roomId },
			data: { isActive: false },
		});

		await syncHostelStartingPrice(tx, room.hostelId);

		return { deleted: true, archived: true };
	});
};

export const RoomService = {
	createRoom,
	updateRoom,
	deleteRoom,
	syncHostelStartingPrice,
};
