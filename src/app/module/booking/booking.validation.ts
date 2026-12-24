import { startOfDay } from "date-fns";
import { z } from "zod";
import { BookingStatus } from "../../../generated/prisma/enums.js";
import {
	emptyToUndefined,
	limitQueryField,
	pageQueryField,
} from "../../utils/validation.js";

const moveInDateField = z.coerce
	.date({ error: "Move-in date must be a valid date." })
	.refine(
		(date) => !Number.isNaN(date.getTime()),
		"Move-in date must be a valid date.",
	)
	.refine(
		(date) => date >= startOfDay(new Date()),
		"Move-in date cannot be in the past.",
	);

const noteField = z.preprocess(
	emptyToUndefined,
	z
		.string()
		.trim()
		.max(1000, "Note must be at most 1000 characters long")
		.nullable()
		.optional(),
);

const CreateBookingZodSchema = z
	.object({
		seatId: z.string().trim().min(1, "Seat is required."),
		moveInDate: moveInDateField,
		durationMonths: z
			.number("Duration must be a number.")
			.int("Duration must be a whole number of months.")
			.min(1, "Duration must be between 1 and 12 months.")
			.max(12, "Duration must be between 1 and 12 months."),
		note: noteField,
	})
	.strict();

const UpdateBookingZodSchema = z
	.object({
		moveInDate: moveInDateField.optional(),
		note: noteField,
	})
	.strict()
	.refine((data) => data.moveInDate !== undefined || data.note !== undefined, {
		message: "Provide at least one of moveInDate or note to update.",
	});

const RejectBookingZodSchema = z
	.object({
		reason: z
			.string()
			.trim()
			.min(1, "A rejection reason is required.")
			.max(500, "Rejection reason must be at most 500 characters long."),
	})
	.strict();

const BookingListQueryZodSchema = z.object({
	status: z.preprocess(emptyToUndefined, z.enum(BookingStatus).optional()),
	page: pageQueryField(),
	limit: limitQueryField(20, 100),
});

export const BookingValidation = {
	CreateBookingZodSchema,
	UpdateBookingZodSchema,
	RejectBookingZodSchema,
	BookingListQueryZodSchema,
};
