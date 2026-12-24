import type { Request, Response } from "express";
import httpStatus from "http-status";
import { AppError } from "../../utils/AppError.js";
import { catchAsync } from "../../utils/catchAsync.js";
import { sendResponse } from "../../utils/sendResponse.js";
import type { IRequestUser } from "../auth/auth.interface.js";
import { HostelService } from "./hostel.service.js";

const requireUser = (req: Request): IRequestUser => {
	if (!req.user) {
		throw new AppError(
			httpStatus.UNAUTHORIZED,
			"User information is missing in the request.",
		);
	}
	return req.user;
};

const listHostels = catchAsync(async (req: Request, res: Response) => {
	const { data, meta } = await HostelService.listHostels(req.query as never);

	sendResponse(res, {
		statusCode: httpStatus.OK,
		success: true,
		message: "Hostels fetched successfully.",
		data,
		meta,
	});
});

const getFeaturedHostels = catchAsync(async (_req: Request, res: Response) => {
	const result = await HostelService.getFeaturedHostels();

	sendResponse(res, {
		statusCode: httpStatus.OK,
		success: true,
		message: "Featured hostels fetched successfully.",
		data: result,
	});
});

const getHostelDetails = catchAsync(async (req: Request, res: Response) => {
	const result = await HostelService.getHostelDetails(String(req.params.id));

	sendResponse(res, {
		statusCode: httpStatus.OK,
		success: true,
		message: "Hostel fetched successfully.",
		data: result,
	});
});

const createHostel = catchAsync(async (req: Request, res: Response) => {
	const result = await HostelService.createHostel(requireUser(req), req.body);

	sendResponse(res, {
		statusCode: httpStatus.CREATED,
		success: true,
		message:
			result.approvalStatus === "APPROVED"
				? "Hostel created and approved successfully."
				: "Hostel created successfully and is awaiting admin approval.",
		data: result,
	});
});

const getMyHostels = catchAsync(async (req: Request, res: Response) => {
	const result = await HostelService.getMyHostels(requireUser(req));

	sendResponse(res, {
		statusCode: httpStatus.OK,
		success: true,
		message: "Your hostels fetched successfully.",
		data: result,
	});
});

const updateHostel = catchAsync(async (req: Request, res: Response) => {
	const result = await HostelService.updateHostel(
		requireUser(req),
		String(req.params.id),
		req.body,
	);

	sendResponse(res, {
		statusCode: httpStatus.OK,
		success: true,
		message: "Hostel updated successfully.",
		data: result,
	});
});

const deleteHostel = catchAsync(async (req: Request, res: Response) => {
	const result = await HostelService.deleteHostel(
		requireUser(req),
		String(req.params.id),
	);

	sendResponse(res, {
		statusCode: httpStatus.OK,
		success: true,
		message: result.archived
			? "Hostel archived successfully. Historical bookings were kept."
			: "Hostel deleted successfully.",
		data: result,
	});
});

const adminListHostels = catchAsync(async (req: Request, res: Response) => {
	const { data, meta } = await HostelService.adminListHostels(
		req.query as never,
	);

	sendResponse(res, {
		statusCode: httpStatus.OK,
		success: true,
		message: "Hostels fetched successfully.",
		data,
		meta,
	});
});

const adminUpdateHostel = catchAsync(async (req: Request, res: Response) => {
	const result = await HostelService.adminUpdateHostel(
		String(req.params.id),
		req.body,
	);

	sendResponse(res, {
		statusCode: httpStatus.OK,
		success: true,
		message: "Hostel updated successfully.",
		data: result,
	});
});

export const HostelController = {
	listHostels,
	getFeaturedHostels,
	getHostelDetails,
	createHostel,
	getMyHostels,
	updateHostel,
	deleteHostel,
	adminListHostels,
	adminUpdateHostel,
};
