import httpStatus from "http-status";
import { Role } from "../../generated/prisma/enums.js";
import type { IRequestUser } from "../module/auth/auth.interface.js";
import { AppError } from "./AppError.js";

export const assertCanManageHostel = (
	user: IRequestUser,
	hostel: { managerId: string },
	resourceLabel = "hostels",
) => {
	if (user.role !== Role.ADMIN && hostel.managerId !== user.userId) {
		throw new AppError(
			httpStatus.FORBIDDEN,
			`You can only modify ${resourceLabel} that belong to you.`,
		);
	}
};
