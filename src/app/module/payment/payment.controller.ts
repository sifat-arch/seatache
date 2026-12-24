import type { Request, Response } from "express";
import httpStatus from "http-status";
import { AppError } from "../../utils/AppError.js";
import { catchAsync } from "../../utils/catchAsync.js";
import { sendResponse } from "../../utils/sendResponse.js";
import type { IRequestUser } from "../auth/auth.interface.js";
import type { IPaymentListQuery } from "./payment.interface.js";
import { PaymentService } from "./payment.service.js";

const requireUser = (req: Request): IRequestUser => {
	if (!req.user) {
		throw new AppError(
			httpStatus.UNAUTHORIZED,
			"User information is missing in the request.",
		);
	}
	return req.user;
};

const createCheckoutSession = catchAsync(
	async (req: Request, res: Response) => {
		const result = await PaymentService.createCheckoutSession(
			requireUser(req),
			req.body,
		);

		sendResponse(res, {
			statusCode: httpStatus.CREATED,
			success: true,
			message: "Stripe checkout session created successfully.",
			data: result,
		});
	},
);

const webhook = catchAsync(async (req: Request, res: Response) => {
	const signatureHeader = req.headers["stripe-signature"];
	const signature = Array.isArray(signatureHeader)
		? signatureHeader[0]
		: signatureHeader;

	const rawBody = Buffer.isBuffer(req.body)
		? req.body
		: typeof req.body === "string"
			? req.body
			: Buffer.from("");

	const result = await PaymentService.verifyAndHandleWebhook(
		rawBody,
		signature,
	);

	// Stripe only needs a 2xx acknowledgement. Returning the processing result
	// is useful for logs and local testing.
	res.status(httpStatus.OK).json({
		success: true,
		statusCode: httpStatus.OK,
		message: "Stripe webhook processed.",
		data: result,
	});
});

const getMyPayments = catchAsync(async (req: Request, res: Response) => {
	const { data, meta } = await PaymentService.getMyPayments(
		requireUser(req),
		req.query as unknown as IPaymentListQuery,
	);

	sendResponse(res, {
		statusCode: httpStatus.OK,
		success: true,
		message: "Payments fetched successfully.",
		data,
		meta,
	});
});

const getManagerPayments = catchAsync(async (req: Request, res: Response) => {
	const { data, meta } = await PaymentService.getManagerPayments(
		requireUser(req),
		req.query as unknown as IPaymentListQuery,
	);

	sendResponse(res, {
		statusCode: httpStatus.OK,
		success: true,
		message: "Payments fetched successfully.",
		data,
		meta,
	});
});

const getAdminPayments = catchAsync(async (req: Request, res: Response) => {
	const { data, meta } = await PaymentService.getAdminPayments(
		req.query as unknown as IPaymentListQuery,
	);

	sendResponse(res, {
		statusCode: httpStatus.OK,
		success: true,
		message: "Payments fetched successfully.",
		data,
		meta,
	});
});

export const PaymentController = {
	createCheckoutSession,
	webhook,
	getMyPayments,
	getManagerPayments,
	getAdminPayments,
};
