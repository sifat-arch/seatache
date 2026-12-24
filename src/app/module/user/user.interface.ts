import type { Role } from "../../../generated/prisma/enums.js";

export interface IUpdateProfilePayload {
	name?: string;
	phone?: string | null;
	university?: string | null;
	avatar?: string | null;
}

export interface IAdminListUsersQuery {
	search?: string;
	role?: Role;
	page: number;
	limit: number;
}

export interface IChangeRolePayload {
	role: Role;
}

export interface IBlockUserPayload {
	isBlocked?: boolean;
}
