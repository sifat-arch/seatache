import type { NextFunction, Request, Response } from "express";
import httpStatus from "http-status";
import type { JwtPayload } from "jsonwebtoken";
import type { Role } from "../../generated/prisma/enums.js";
import config from "../config/index.js";
import { prisma } from "../lib/prisma.js";
import { AppError } from "../utils/AppError.js";
import { catchAsync } from "../utils/catchAsync.js";
import { jwtUtils } from "../utils/jwt.js";

export interface RequestUser {
	userId: string;
	id: string;
	email: string;
	name: string;
	role: Role;
}

declare global {
	namespace Express {
		interface Request {
			user?: RequestUser;
		}
	}
}

// auth(Role.ADMIN, Role.MANAGER) -> only ADMIN or MANAGER may continue.
// auth() -> any authenticated, non-blocked user may continue.
export const auth = (...requiredRoles: Role[]) => {
	return catchAsync(
		async (req: Request, _res: Response, next: NextFunction) => {
			const cookieToken =
				typeof req.cookies?.accessToken === "string"
					? req.cookies.accessToken
					: undefined;
			const header = req.headers.authorization;
			const headerToken = header?.startsWith("Bearer ")
				? header.slice("Bearer ".length).trim()
				: header?.trim();
			const token = cookieToken || headerToken;

			if (!token) {
				throw new AppError(
					httpStatus.UNAUTHORIZED,
					"You are not logged in. Please log in to access this resource.",
				);
			}

			const verifiedToken = jwtUtils.verifyToken(token, config.jwt_secret);

			if (!verifiedToken.success || !verifiedToken.data) {
				throw new AppError(
					httpStatus.UNAUTHORIZED,
					"Invalid or expired token. Please log in again.",
				);
			}

			if (typeof verifiedToken.data === "string") {
				throw new AppError(
					httpStatus.UNAUTHORIZED,
					"Invalid or expired token. Please log in again.",
				);
			}

			const payload = verifiedToken.data as JwtPayload;
			const userId = typeof payload.id === "string" ? payload.id : undefined;

			if (!userId) {
				throw new AppError(
					httpStatus.UNAUTHORIZED,
					"Invalid or expired token. Please log in again.",
				);
			}

			// Always read the current role and block flag from the database. A role
			// change or block therefore takes effect on the very next request, even
			// for tokens issued earlier.
			const user = await prisma.user.findUnique({
				where: { id: userId },
				select: {
					id: true,
					name: true,
					email: true,
					role: true,
					isBlocked: true,
				},
			});

			if (!user) {
				throw new AppError(
					httpStatus.UNAUTHORIZED,
					"User not found. Please log in again.",
				);
			}

			if (user.isBlocked) {
				throw new AppError(
					httpStatus.FORBIDDEN,
					"Your account has been blocked. Please contact support.",
				);
			}

			if (requiredRoles.length > 0 && !requiredRoles.includes(user.role)) {
				throw new AppError(
					httpStatus.FORBIDDEN,
					"Forbidden. You don't have permission to access this resource.",
				);
			}

			req.user = {
				userId: user.id,
				id: user.id,
				email: user.email,
				name: user.name,
				role: user.role,
			};

			next();
		},
	);
};
