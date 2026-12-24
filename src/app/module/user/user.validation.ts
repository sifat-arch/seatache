import { z } from "zod";
import { Role } from "../../../generated/prisma/enums.js";
import {
	emptyToUndefined,
	limitQueryField,
	optionalQueryString,
	pageQueryField,
} from "../../utils/validation.js";

const nullableUrlField = z.preprocess(
	emptyToUndefined,
	z
		.string()
		.trim()
		.max(2048, "Avatar URL is too long")
		.refine(
			(value) =>
				/^https?:\/\//i.test(value) && z.url().safeParse(value).success,
			"Avatar must be a valid http(s) URL",
		)
		.nullable()
		.optional(),
);

const UpdateProfileZodSchema = z
	.object({
		name: z
			.string()
			.trim()
			.min(2, "Name must be at least 2 characters long")
			.max(100, "Name must be at most 100 characters long")
			.optional(),
		phone: z.preprocess(
			emptyToUndefined,
			z
				.string()
				.trim()
				.max(30, "Phone number is too long")
				.nullable()
				.optional(),
		),
		university: z.preprocess(
			emptyToUndefined,
			z
				.string()
				.trim()
				.max(150, "University name is too long")
				.nullable()
				.optional(),
		),
		avatar: nullableUrlField,
	})
	.strict()
	.refine((data) => Object.keys(data).length > 0, {
		message: "At least one profile field must be provided.",
	});

const AdminListUsersQueryZodSchema = z.object({
	search: optionalQueryString(100),
	role: z.preprocess(emptyToUndefined, z.enum(Role).optional()),
	page: pageQueryField(),
	limit: limitQueryField(20, 100),
});

const ChangeRoleZodSchema = z
	.object({
		role: z.enum(Role, {
			error: "Role must be STUDENT, MANAGER, or ADMIN.",
		}),
	})
	.strict();

const BlockUserZodSchema = z
	.object({
		isBlocked: z.boolean("isBlocked must be true or false.").optional(),
	})
	.strict();

export const UserValidation = {
	UpdateProfileZodSchema,
	AdminListUsersQueryZodSchema,
	ChangeRoleZodSchema,
	BlockUserZodSchema,
};
