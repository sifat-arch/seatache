import { z } from "zod";
import { SeatStatus } from "../../../generated/prisma/enums.js";

const UpdateSeatZodSchema = z
	.object({
		label: z
			.string()
			.trim()
			.min(1, "Seat label is required")
			.max(20, "Seat label must be at most 20 characters long")
			.optional(),
		status: z
			.enum([SeatStatus.AVAILABLE, SeatStatus.MAINTENANCE], {
				error: "Seat status can only be set to AVAILABLE or MAINTENANCE.",
			})
			.optional(),
	})
	.strict()
	.refine((data) => data.label !== undefined || data.status !== undefined, {
		message: "At least one of label or status must be provided.",
	});

export const SeatValidation = {
	UpdateSeatZodSchema,
};
