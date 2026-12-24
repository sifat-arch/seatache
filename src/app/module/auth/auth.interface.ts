import type { Role } from "../../../generated/prisma/enums.js";

export interface IRegisterPayload {
	name: string;
	email: string;
	password: string;
	phone?: string;
}

export interface ILoginPayload {
	email: string;
	password: string;
}

export interface IGoogleLoginPayload {
	credential: string;
}

export interface IRequestUser {
	userId: string;
	id: string;
	email: string;
	name: string;
	role: Role;
}
