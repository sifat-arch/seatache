import type { Prisma } from "../../generated/prisma/client.js";

export const publicUserSelect = {
	id: true,
	name: true,
	email: true,
	phone: true,
	university: true,
	avatar: true,
	role: true,
	provider: true,
	isBlocked: true,
	createdAt: true,
	updatedAt: true,
} satisfies Prisma.UserSelect;
