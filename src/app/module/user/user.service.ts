import httpStatus from "http-status";
import type { Prisma } from "../../../generated/prisma/client.js";
import { prisma } from "../../lib/prisma.js";
import { AppError } from "../../utils/AppError.js";
import { buildMeta, getPagination } from "../../utils/pagination.js";
import { publicUserSelect } from "../../utils/userSelect.js";
import type { IRequestUser } from "../auth/auth.interface.js";
import type {
	IAdminListUsersQuery,
	IBlockUserPayload,
	IChangeRolePayload,
	IUpdateProfilePayload,
} from "./user.interface.js";

const updateMyProfile = async (
	user: IRequestUser,
	payload: IUpdateProfilePayload,
) => {
	// Whitelist the fields that a user may edit. Email and role are read-only.
	const data: {
		name?: string;
		phone?: string | null;
		university?: string | null;
		avatar?: string | null;
	} = {};

	if (payload.name !== undefined) data.name = payload.name;
	if (payload.phone !== undefined) data.phone = payload.phone;
	if (payload.university !== undefined) data.university = payload.university;
	if (payload.avatar !== undefined) data.avatar = payload.avatar;

	if (Object.keys(data).length === 0) {
		throw new AppError(
			httpStatus.BAD_REQUEST,
			"At least one profile field must be provided.",
		);
	}

	const updatedUser = await prisma.user.update({
		where: { id: user.userId },
		data,
		select: publicUserSelect,
	});

	return updatedUser;
};

const listUsers = async (query: IAdminListUsersQuery) => {
	const { page, limit, skip, take } = getPagination(query, 20, 100);

	const where: Prisma.UserWhereInput = {};

	if (query.search) {
		where.OR = [
			{ name: { contains: query.search, mode: "insensitive" } },
			{ email: { contains: query.search, mode: "insensitive" } },
		];
	}

	if (query.role) {
		where.role = query.role;
	}

	const [data, total] = await Promise.all([
		prisma.user.findMany({
			where,
			select: publicUserSelect,
			orderBy: { createdAt: "desc" },
			skip,
			take,
		}),
		prisma.user.count({ where }),
	]);

	return {
		data,
		meta: buildMeta(page, limit, total),
	};
};

const changeUserRole = async (
	admin: IRequestUser,
	targetUserId: string,
	payload: IChangeRolePayload,
) => {
	if (targetUserId === admin.userId) {
		throw new AppError(
			httpStatus.BAD_REQUEST,
			"You cannot change your own role.",
		);
	}

	const targetUser = await prisma.user.findUnique({
		where: { id: targetUserId },
		select: { id: true, role: true },
	});

	if (!targetUser) {
		throw new AppError(httpStatus.NOT_FOUND, "User not found.");
	}

	const updatedUser = await prisma.user.update({
		where: { id: targetUserId },
		data: { role: payload.role },
		select: publicUserSelect,
	});

	return updatedUser;
};

const setUserBlocked = async (
	admin: IRequestUser,
	targetUserId: string,
	payload: IBlockUserPayload,
) => {
	if (targetUserId === admin.userId) {
		throw new AppError(
			httpStatus.BAD_REQUEST,
			"You cannot block or unblock your own account.",
		);
	}

	const targetUser = await prisma.user.findUnique({
		where: { id: targetUserId },
		select: { id: true, isBlocked: true },
	});

	if (!targetUser) {
		throw new AppError(httpStatus.NOT_FOUND, "User not found.");
	}

	const nextBlockedState = payload.isBlocked ?? !targetUser.isBlocked;

	const updatedUser = await prisma.user.update({
		where: { id: targetUserId },
		data: { isBlocked: nextBlockedState },
		select: publicUserSelect,
	});

	return updatedUser;
};

export const UserService = {
	updateMyProfile,
	listUsers,
	changeUserRole,
	setUserBlocked,
};
