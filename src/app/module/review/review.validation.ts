import { z } from "zod";
import { emptyToUndefined } from "../../utils/validation.js";

const ratingField = z
	.number("Rating must be a number.")
	.int("Rating must be a whole number.")
	.min(1, "Rating must be at least 1.")
	.max(5, "Rating must be at most 5.");

const commentField = z
	.string("Comment must be text.")
	.trim()
	.min(3, "Comment must be at least 3 characters long.")
	.max(1000, "Comment must be at most 1000 characters long.");

const CreateReviewZodSchema = z
	.object({
		hostelId: z.string().trim().min(1, "Hostel ID is required."),
		rating: ratingField,
		comment: commentField,
	})
	.strict();

const UpdateReviewZodSchema = z
	.object({
		rating: ratingField.optional(),
		comment: z.preprocess(emptyToUndefined, commentField.optional()),
	})
	.strict()
	.refine((data) => data.rating !== undefined || data.comment !== undefined, {
		message: "Provide at least one of rating or comment to update.",
	});

export const ReviewValidation = {
	CreateReviewZodSchema,
	UpdateReviewZodSchema,
};
