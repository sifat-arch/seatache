import type { Request, Response } from "express";
import httpStatus from "http-status";
import { AppError } from "../../utils/AppError.js";
import { catchAsync } from "../../utils/catchAsync.js";
import { sendResponse } from "../../utils/sendResponse.js";
import type { IRequestUser } from "../auth/auth.interface.js";
import { UserService } from "./user.service.js";

const requireUser = (req: Request): IRequestUser => {
	if (!req.user) {
		throw new AppError(
			httpStatus.UNAUTHORIZED,
			"User information is missing in the request.",
		);
	}
	return req.user;
};

const updateMyProfile = catchAsync(async (req: Request, res: Response) => {
	const result = await UserService.updateMyProfile(requireUser(req), req.body);

	sendResponse(res, {
		statusCode: httpStatus.OK,
		success: true,
		message: "Profile updated successfully.",
		data: result,
	});
});

const listUsers = catchAsync(async (req: Request, res: Response) => {
	const { data, meta } = await UserService.listUsers(req.query as never);

	sendResponse(res, {
		statusCode: httpStatus.OK,
		success: true,
		message: "Users fetched successfully.",
		data,
		meta,
	});
});

const changeUserRole = catchAsync(async (req: Request, res: Response) => {
	const targetUserId = String(req.params.id);
	const result = await UserService.changeUserRole(
		requireUser(req),
		targetUserId,
		req.body,
	);

	sendResponse(res, {
		statusCode: httpStatus.OK,
		success: true,
		message: "User role updated successfully.",
		data: result,
	});
});

const setUserBlocked = catchAsync(async (req: Request, res: Response) => {
	const targetUserId = String(req.params.id);
	const result = await UserService.setUserBlocked(
		requireUser(req),
		targetUserId,
		req.body,
	);

	sendResponse(res, {
		statusCode: httpStatus.OK,
		success: true,
		message: result.isBlocked
			? "User blocked successfully."
			: "User unblocked successfully.",
		data: result,
	});
});

export const UserController = {
	updateMyProfile,
	listUsers,
	changeUserRole,
	setUserBlocked,
};
