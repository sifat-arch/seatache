import type { NextFunction, Request, Response } from "express";
import httpStatus from "http-status";
import type z from "zod";
import { AppError } from "../utils/AppError.js";
import { catchAsync } from "../utils/catchAsync.js";

type RequestPart = "body" | "query" | "params";

export const validateRequest = (
	zodSchema: z.ZodType,
	part: RequestPart = "body",
) => {
	return catchAsync(
		async (req: Request, _res: Response, next: NextFunction) => {
			const payload =
				part === "body"
					? (req.body ?? {})
					: part === "query"
						? (req.query ?? {})
						: (req.params ?? {});

			const result = await zodSchema.safeParseAsync(payload);

			if (!result.success) {
				const errors = result.error.issues.map((issue) => ({
					path: issue.path.join("."),
					message: issue.message,
				}));

				throw new AppError(
					httpStatus.BAD_REQUEST,
					errors[0]?.message || "Validation failed",
					errors,
				);
			}

			if (part === "body") {
				req.body = result.data;
			} else {
				// Express 5 exposes req.query / req.params through prototype getters.
				// Shadow them with the parsed, typed result.
				Object.defineProperty(req, part, {
					value: result.data,
					writable: true,
					configurable: true,
					enumerable: true,
				});
			}

			next();
		},
	);
};
