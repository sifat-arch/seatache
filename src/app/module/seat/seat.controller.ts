import type { Request, Response } from "express";
import httpStatus from "http-status";
import { AppError } from "../../utils/AppError.js";
import { catchAsync } from "../../utils/catchAsync.js";
import { sendResponse } from "../../utils/sendResponse.js";
import type { IRequestUser } from "../auth/auth.interface.js";
import { SeatService } from "./seat.service.js";

const updateSeat = catchAsync(async (req: Request, res: Response) => {
	if (!req.user) {
		throw new AppError(
			httpStatus.UNAUTHORIZED,
			"User information is missing in the request.",
		);
	}

	const result = await SeatService.updateSeat(
		req.user as IRequestUser,
		String(req.params.id),
		req.body,
	);

	sendResponse(res, {
		statusCode: httpStatus.OK,
		success: true,
		message: "Seat updated successfully.",
		data: result,
	});
});

export const SeatController = {
	updateSeat,
};
