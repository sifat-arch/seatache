import type { Request, Response } from "express";
import httpStatus from "http-status";
import { AppError } from "../../utils/AppError.js";
import { catchAsync } from "../../utils/catchAsync.js";
import { sendResponse } from "../../utils/sendResponse.js";
import type { IRequestUser } from "../auth/auth.interface.js";
import { BookingService } from "./booking.service.js";

const requireUser = (req: Request): IRequestUser => {
	if (!req.user) {
		throw new AppError(
			httpStatus.UNAUTHORIZED,
			"User information is missing in the request.",
		);
	}
	return req.user;
};

const createBooking = catchAsync(async (req: Request, res: Response) => {
	const result = await BookingService.createBooking(requireUser(req), req.body);

	sendResponse(res, {
		statusCode: httpStatus.CREATED,
		success: true,
		message:
			"Application submitted successfully. Waiting for manager approval.",
		data: result,
	});
});

const getMyBookings = catchAsync(async (req: Request, res: Response) => {
	const { data, meta } = await BookingService.getMyBookings(
		requireUser(req),
		req.query as never,
	);

	sendResponse(res, {
		statusCode: httpStatus.OK,
		success: true,
		message: "Bookings fetched successfully.",
		data,
		meta,
	});
});

const getManagerBookings = catchAsync(async (req: Request, res: Response) => {
	const { data, meta } = await BookingService.getManagerBookings(
		requireUser(req),
		req.query as never,
	);

	sendResponse(res, {
		statusCode: httpStatus.OK,
		success: true,
		message: "Applications fetched successfully.",
		data,
		meta,
	});
});

const getAdminBookings = catchAsync(async (req: Request, res: Response) => {
	const { data, meta } = await BookingService.getAdminBookings(
		req.query as never,
	);

	sendResponse(res, {
		statusCode: httpStatus.OK,
		success: true,
		message: "Bookings fetched successfully.",
		data,
		meta,
	});
});

const getBookingById = catchAsync(async (req: Request, res: Response) => {
	const result = await BookingService.getBookingById(
		requireUser(req),
		String(req.params.id),
	);

	sendResponse(res, {
		statusCode: httpStatus.OK,
		success: true,
		message: "Booking fetched successfully.",
		data: result,
	});
});

const updateBooking = catchAsync(async (req: Request, res: Response) => {
	const result = await BookingService.updateBooking(
		requireUser(req),
		String(req.params.id),
		req.body,
	);

	sendResponse(res, {
		statusCode: httpStatus.OK,
		success: true,
		message: "Booking updated successfully.",
		data: result,
	});
});

const cancelBooking = catchAsync(async (req: Request, res: Response) => {
	const result = await BookingService.cancelBooking(
		requireUser(req),
		String(req.params.id),
	);

	sendResponse(res, {
		statusCode: httpStatus.OK,
		success: true,
		message: "Booking cancelled successfully.",
		data: result,
	});
});

const approveBooking = catchAsync(async (req: Request, res: Response) => {
	const result = await BookingService.approveBooking(
		requireUser(req),
		String(req.params.id),
	);

	sendResponse(res, {
		statusCode: httpStatus.OK,
		success: true,
		message: "Booking approved successfully. The seat is now reserved.",
		data: result,
	});
});

const rejectBooking = catchAsync(async (req: Request, res: Response) => {
	const result = await BookingService.rejectBooking(
		requireUser(req),
		String(req.params.id),
		req.body,
	);

	sendResponse(res, {
		statusCode: httpStatus.OK,
		success: true,
		message: "Booking rejected successfully.",
		data: result,
	});
});

const completeBooking = catchAsync(async (req: Request, res: Response) => {
	const result = await BookingService.completeBooking(
		requireUser(req),
		String(req.params.id),
	);

	sendResponse(res, {
		statusCode: httpStatus.OK,
		success: true,
		message: "Booking marked as completed. The seat is now available.",
		data: result,
	});
});

export const BookingController = {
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
