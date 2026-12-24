import type { PaymentStatus } from "../../../generated/prisma/enums.js";

export interface ICreateCheckoutSessionPayload {
	bookingId: string;
}

export interface IPaymentListQuery {
	status?: PaymentStatus;
	page: number;
	limit: number;
}
