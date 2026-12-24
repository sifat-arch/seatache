import { z } from "zod";
import { RoomType } from "../../../generated/prisma/enums.js";
import { emptyToUndefined, moneyField } from "../../utils/validation.js";

const roomShape = {
	roomNumber: z
		.string()
		.trim()
		.min(1, "Room number is required")
		.max(20, "Room number must be at most 20 characters long"),
	floor: z
		.number("Floor must be a number")
		.int("Floor must be a whole number")
		.min(-5, "Floor is too low")
		.max(200, "Floor is too high"),
	type: z.enum(RoomType, {
		error: "Room type must be SINGLE, DOUBLE, TRIPLE, or SHARED.",
	}),
	capacity: z
		.number("Capacity must be a number")
		.int("Capacity must be a whole number")
		.min(1, "Capacity must be at least 1")
		.max(52, "Capacity can be at most 52 seats per room"),
	monthlyRent: moneyField({ positive: true }),
	attachedBath: z.boolean("attachedBath must be true or false"),
	balcony: z.boolean("balcony must be true or false"),
	description: z.preprocess(
		emptyToUndefined,
		z
			.string()
			.trim()
			.max(1000, "Description is too long")
			.nullable()
			.optional(),
	),
};

const CreateRoomZodSchema = z
	.object({
		...roomShape,
		attachedBath: roomShape.attachedBath.optional().default(false),
		balcony: roomShape.balcony.optional().default(false),
	})
	.strict();

const UpdateRoomZodSchema = z
	.object({
		roomNumber: roomShape.roomNumber.optional(),
		floor: roomShape.floor.optional(),
		type: roomShape.type.optional(),
		// Capacity is fixed after creation. Reject it explicitly instead of
		// silently stripping it so callers know the field cannot be edited.
		capacity: z
			.never({
				error:
					"Room capacity cannot be changed after creation. Delete and recreate the room instead.",
			})
			.optional(),
		monthlyRent: roomShape.monthlyRent.optional(),
		attachedBath: roomShape.attachedBath.optional(),
		balcony: roomShape.balcony.optional(),
		description: roomShape.description,
	})
	.strict()
	.refine(
		(data) =>
			Object.keys(data).filter(
				(key) => data[key as keyof typeof data] !== undefined,
			).length > 0,
		{ message: "At least one room field must be provided." },
	);

export const RoomValidation = {
	CreateRoomZodSchema,
	UpdateRoomZodSchema,
};
