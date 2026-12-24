import type { Request, Response } from "express";
import httpStatus from "http-status";
import { AppError } from "../../utils/AppError";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import type { IRequestUser } from "../auth/auth.interface";
import { ReviewService } from "./review.service";

const requireUser = (req: Request): IRequestUser => {
	if (!req.user) {
		throw new AppError(
			httpStatus.UNAUTHORIZED,
			"User information is missing in the request.",
		);
	}
	return req.user;
};

const createReview = catchAsync(async (req: Request, res: Response) => {
	const result = await ReviewService.createReview(requireUser(req), req.body);

	sendResponse(res, {
		statusCode: httpStatus.CREATED,
		success: true,
		message: "Review created successfully.",
		data: result,
	});
});

const updateReview = catchAsync(async (req: Request, res: Response) => {
	const result = await ReviewService.updateReview(
		requireUser(req),
		String(req.params.id),
		req.body,
	);

	sendResponse(res, {
		statusCode: httpStatus.OK,
		success: true,
		message: "Review updated successfully.",
		data: result,
	});
});

const deleteReview = catchAsync(async (req: Request, res: Response) => {
	const result = await ReviewService.deleteReview(
		requireUser(req),
		String(req.params.id),
	);

	sendResponse(res, {
		statusCode: httpStatus.OK,
		success: true,
		message: "Review deleted successfully.",
		data: result,
	});
});

export const ReviewController = {
	createReview,
	updateReview,
	deleteReview,
};
