import { rateLimit } from "express-rate-limit";
import httpStatus from "http-status";
import config from "../config/index.js";

const FIFTEEN_MINUTES = 15 * 60 * 1000;

export const authRateLimiter = rateLimit({
	windowMs: FIFTEEN_MINUTES,
	limit: config.is_test ? 100000 : 30,
	standardHeaders: "draft-8",
	legacyHeaders: false,
	handler: (_req, res) => {
		res.status(httpStatus.TOO_MANY_REQUESTS).json({
			success: false,
			statusCode: httpStatus.TOO_MANY_REQUESTS,
			message:
				"Too many authentication attempts. Please try again in a few minutes.",
		});
	},
});
