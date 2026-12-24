import type { Request, Response } from "express";
import httpStatus from "http-status";
import { Role } from "../../../generated/prisma/enums.js";
import { AppError } from "../../utils/AppError.js";
import { catchAsync } from "../../utils/catchAsync.js";
import { sendResponse } from "../../utils/sendResponse.js";
import type { IRequestUser } from "../auth/auth.interface.js";
import { StatsService } from "./stats.service.js";

const requireUser = (req: Request): IRequestUser => {
	if (!req.user) {
		throw new AppError(
			httpStatus.UNAUTHORIZED,
			"User information is missing in the request.",
		);
	}
	return req.user;
};

const getStudentStats = catchAsync(async (req: Request, res: Response) => {
	const result = await StatsService.getStudentStats(requireUser(req));

	sendResponse(res, {
		statusCode: httpStatus.OK,
		success: true,
		message: "Student stats fetched successfully.",
		data: result,
	});
});

const getManagerStats = catchAsync(async (req: Request, res: Response) => {
	const result = await StatsService.getManagerStats(requireUser(req));

	sendResponse(res, {
		statusCode: httpStatus.OK,
		success: true,
		message: "Manager stats fetched successfully.",
		data: result,
	});
});

const getAdminStats = catchAsync(async (_req: Request, res: Response) => {
	const result = await StatsService.getAdminStats();

	sendResponse(res, {
		statusCode: httpStatus.OK,
		success: true,
		message: "Admin stats fetched successfully.",
		data: result,
	});
});

const getMyStats = catchAsync(async (req: Request, res: Response) => {
	const user = requireUser(req);
	const result = await StatsService.getStats(user.role, user);

	sendResponse(res, {
		statusCode: httpStatus.OK,
		success: true,
		message: "Stats fetched successfully.",
		data: result,
	});
});

export const StatsController = {
	getStudentStats,
	getManagerStats,
	getAdminStats,
	getMyStats,
};

export const statsRoles = [Role.STUDENT, Role.MANAGER, Role.ADMIN];
