import type { BookingStatus } from "../../../generated/prisma/enums.js";

export interface ICreateBookingPayload {
	seatId: string;
	moveInDate: Date;
	durationMonths: number;
	note?: string | null;
}

export interface IUpdateBookingPayload {
	moveInDate?: Date;
	note?: string | null;
}

export interface IRejectBookingPayload {
	reason: string;
}

export interface IBookingListQuery {
	status?: BookingStatus;
	page: number;
	limit: number;
}
