import {
	BookingStatus,
	PaymentStatus,
	SeatStatus,
} from "../../../generated/prisma/enums.js";
import type { Prisma } from "../../../generated/prisma/client.js";
import { prisma } from "../../lib/prisma.js";

export type TxClient = Prisma.TransactionClient;

/**
 * Row-level locks are taken in a fixed order (seat, then booking) by every
 * operation that changes seat/booking state. That serialises approval, cancel,
 * completion and webhook confirmation without deadlocking.
 */
export const lockSeatRow = async (tx: TxClient, seatId: string) => {
	await tx.$queryRaw`SELECT "id" FROM "Seat" WHERE "id" = ${seatId} FOR UPDATE`;
};

export const lockBookingRow = async (tx: TxClient, bookingId: string) => {
	await tx.$queryRaw`SELECT "id" FROM "Booking" WHERE "id" = ${bookingId} FOR UPDATE`;
};

/**
 * Lazily expires APPROVED bookings whose 24-hour payment window has passed.
 * Called before booking/seat reads and before approvals. The optional cron job
 * in src/app/lib/cron.ts calls the same function periodically.
 */
export const expireOverdueBookings = async (): Promise<number> => {
	const now = new Date();

	const candidates = await prisma.booking.findMany({
		where: {
			status: BookingStatus.APPROVED,
			paymentDeadline: { lt: now },
		},
		select: { id: true, seatId: true },
		orderBy: { id: "asc" },
	});

	if (candidates.length === 0) return 0;

	return prisma.$transaction(async (tx) => {
		let expiredCount = 0;

		for (const candidate of candidates) {
			await lockSeatRow(tx, candidate.seatId);
			await lockBookingRow(tx, candidate.id);

			const booking = await tx.booking.findUnique({
				where: { id: candidate.id },
				select: {
					id: true,
					status: true,
					paymentStatus: true,
					paymentDeadline: true,
				},
			});

			if (
				!booking ||
				booking.status !== BookingStatus.APPROVED ||
				!booking.paymentDeadline ||
				booking.paymentDeadline >= now
			) {
				continue;
			}

			await tx.payment.updateMany({
				where: { bookingId: booking.id, status: PaymentStatus.PENDING },
				data: { status: PaymentStatus.FAILED },
			});

			await tx.booking.update({
				where: { id: booking.id },
				data: {
					status: BookingStatus.EXPIRED,
					paymentStatus:
						booking.paymentStatus === PaymentStatus.PENDING
							? PaymentStatus.FAILED
							: booking.paymentStatus,
				},
			});

			await tx.seat.updateMany({
				where: { id: candidate.seatId, status: SeatStatus.RESERVED },
				data: { status: SeatStatus.AVAILABLE },
			});

			expiredCount += 1;
		}

		return expiredCount;
	});
};
