import { z } from "zod";
import { PaymentStatus } from "../../../generated/prisma/enums.js";
import {
	emptyToUndefined,
	limitQueryField,
	pageQueryField,
} from "../../utils/validation.js";

const CreateCheckoutSessionZodSchema = z
	.object({
		bookingId: z.string().trim().min(1, "Booking ID is required."),
	})
	.strict();

const PaymentListQueryZodSchema = z.object({
	status: z.preprocess(emptyToUndefined, z.enum(PaymentStatus).optional()),
	page: pageQueryField(),
	limit: limitQueryField(20, 100),
});

export const PaymentValidation = {
	CreateCheckoutSessionZodSchema,
	PaymentListQueryZodSchema,
};
