import { z } from "zod";
import { emptyToUndefined } from "../../utils/validation.js";

const emailField = z
	.string()
	.trim()
	.pipe(z.email("Please provide a valid email address"));

const RegisterZodSchema = z
	.object({
		name: z
			.string()
			.trim()
			.min(2, "Name must be at least 2 characters long")
			.max(100, "Name must be at most 100 characters long"),
		email: emailField,
		password: z
			.string()
			.min(6, "Password must be at least 6 characters long")
			.max(72, "Password must be at most 72 characters long"),
		phone: z.preprocess(
			emptyToUndefined,
			z.string().trim().max(30, "Phone number is too long").optional(),
		),
	})
	// Self-registration always creates a STUDENT. Reject any attempt to send
	// server-managed fields such as role or isBlocked.
	.strict();

const LoginZodSchema = z.object({
	email: emailField,
	password: z.string().min(1, "Password is required"),
});

const GoogleLoginZodSchema = z.object({
	credential: z.string().trim().min(1, "Google credential is required"),
});

export const AuthValidation = {
	RegisterZodSchema,
	LoginZodSchema,
	GoogleLoginZodSchema,
};
