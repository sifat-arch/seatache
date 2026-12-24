import type { NextFunction, Request, Response } from "express";
import httpStatus from "http-status";
import { Prisma } from "../../generated/prisma/client.js";
import config from "../config/index.js";
import { AppError } from "../utils/AppError.js";

export const globalErrorHandler = (
	err: unknown,
	_req: Request,
	res: Response,
	_next: NextFunction,
) => {
	const isDevelopment = config.node_env === "development";

	if (isDevelopment) {
		console.error("Error from Global Error Handler", err);
	}

	let statusCode: number = httpStatus.INTERNAL_SERVER_ERROR;
	let errorMessage = "Internal Server Error";
	let errors: unknown;

	if (err instanceof AppError) {
		statusCode = err.statusCode;
		errorMessage = err.message;
		errors = err.errors;
	} else if (err instanceof Prisma.PrismaClientValidationError) {
		statusCode = httpStatus.BAD_REQUEST;
		errorMessage =
			"You have provided an incorrect field type or missing fields.";
	} else if (err instanceof Prisma.PrismaClientKnownRequestError) {
		if (err.code === "P2002") {
			statusCode = httpStatus.CONFLICT;
			errorMessage = "A record with this value already exists.";
		} else if (err.code === "P2003") {
			statusCode = httpStatus.CONFLICT;
			errorMessage = "This record is still referenced by other data.";
		} else if (err.code === "P2025") {
			statusCode = httpStatus.NOT_FOUND;
			errorMessage = "The requested record was not found.";
		} else {
			statusCode = httpStatus.BAD_REQUEST;
			errorMessage = "The database request could not be completed.";
		}
	} else if (err instanceof Prisma.PrismaClientInitializationError) {
		statusCode = httpStatus.SERVICE_UNAVAILABLE;
		errorMessage = "Database connection failed.";
	} else if (
		err instanceof SyntaxError &&
		"status" in err &&
		(err as { status?: number }).status === 400
	) {
		statusCode = httpStatus.BAD_REQUEST;
		errorMessage = "Invalid JSON body.";
	} else if (err instanceof Error) {
		const rawStatus =
			(err as { status?: unknown; statusCode?: unknown }).status ??
			(err as { status?: unknown; statusCode?: unknown }).statusCode;
		if (typeof rawStatus === "number" && rawStatus >= 400 && rawStatus < 600) {
			statusCode = rawStatus;
			errorMessage = err.message;
		} else if (!config.is_production) {
			errorMessage = err.message;
		}
	}

	const responseBody: Record<string, unknown> = {
		success: false,
		statusCode,
		message: errorMessage,
	};

	// Validation errors are safe and useful to return in every environment.
	if (Array.isArray(errors)) {
		responseBody.errors = errors;
	}

	if (isDevelopment) {
		responseBody.name = err instanceof Error ? err.name : "Error";
		responseBody.stack = err instanceof Error ? err.stack : undefined;
	}

	res.status(statusCode).json(responseBody);
};
