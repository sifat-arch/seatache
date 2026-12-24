import type { Request, Response } from "express";
import httpStatus from "http-status";
import { AppError } from "../../utils/AppError.js";
import { catchAsync } from "../../utils/catchAsync.js";
import { sendResponse } from "../../utils/sendResponse.js";
import type { IRequestUser } from "../auth/auth.interface.js";
import { RoomService } from "./room.service.js";

const requireUser = (req: Request): IRequestUser => {
	if (!req.user) {
		throw new AppError(
			httpStatus.UNAUTHORIZED,
			"User information is missing in the request.",
		);
	}
	return req.user;
};

const createRoom = catchAsync(async (req: Request, res: Response) => {
	const result = await RoomService.createRoom(
		requireUser(req),
		String(req.params.hostelId),
		req.body,
	);

	sendResponse(res, {
		statusCode: httpStatus.CREATED,
		success: true,
		message: "Room created successfully with seats.",
		data: result,
	});
});

const updateRoom = catchAsync(async (req: Request, res: Response) => {
	const result = await RoomService.updateRoom(
		requireUser(req),
		String(req.params.id),
		req.body,
	);

	sendResponse(res, {
		statusCode: httpStatus.OK,
		success: true,
		message: "Room updated successfully.",
		data: result,
	});
});

const deleteRoom = catchAsync(async (req: Request, res: Response) => {
	const result = await RoomService.deleteRoom(
		requireUser(req),
		String(req.params.id),
	);

	sendResponse(res, {
		statusCode: httpStatus.OK,
		success: true,
		message: result.archived
			? "Room archived successfully. Historical bookings were kept."
			: "Room deleted successfully.",
		data: result,
	});
});

export const RoomController = {
	createRoom,
	updateRoom,
	deleteRoom,
};
