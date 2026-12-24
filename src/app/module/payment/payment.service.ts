import httpStatus from "http-status";
import type Stripe from "stripe";
import {
	BookingStatus,
	PaymentStatus,
	SeatStatus,
} from "../../../generated/prisma/enums.js";
import { Prisma } from "../../../generated/prisma/client.js";
import config from "../../config/index.js";
import { prisma } from "../../lib/prisma.js";
import { stripe } from "../../lib/stripe.js";
import { AppError } from "../../utils/AppError.js";
import { buildMeta, getPagination } from "../../utils/pagination.js";
import type { IRequestUser } from "../auth/auth.interface.js";
import {
	expireOverdueBookings,
	lockBookingRow,
	lockSeatRow,
} from "../booking/booking.lifecycle.js";
import type {
	ICreateCheckoutSessionPayload,
	IPaymentListQuery,
} from "./payment.interface.js";

const paymentInclude = {
	booking: {
		select: {
			id: true,
			status: true,
			paymentStatus: true,
			totalAmount: true,
			moveInDate: true,
			durationMonths: true,
			endDate: true,
			paymentDeadline: true,
			student: {
				select: {
					id: true,
					name: true,
					email: true,
					phone: true,
					university: true,
				},
			},
			seat: {
				select: {
					id: true,
					label: true,
					room: {
						select: {
							id: true,
							roomNumber: true,
							hostel: {
								select: {
									id: true,
									name: true,
									city: true,
									area: true,
									managerId: true,
								},
							},
						},
					},
				},
			},
		},
	},
} satisfies Prisma.PaymentInclude;

type CheckoutBooking = {
	id: string;
	studentId: string;
	status: string;
	paymentStatus: string;
	totalAmount: Prisma.Decimal;
	paymentDeadline: Date | null;
	seat: {
		id: string;
		label: string;
		room: {
			roomNumber: string;
			hostel: { id: string; name: string };
		};
	};
};

const createCheckoutSession = async (
	user: IRequestUser,
	payload: ICreateCheckoutSessionPayload,
) => {
	// An overdue approval must become EXPIRED before payment is attempted.
	await expireOverdueBookings();

	const booking = (await prisma.booking.findUnique({
		where: { id: payload.bookingId },
		select: {
			id: true,
			studentId: true,
			status: true,
			paymentStatus: true,
			totalAmount: true,
			paymentDeadline: true,
			seat: {
				select: {
					id: true,
					label: true,
					room: {
						select: {
							roomNumber: true,
							hostel: { select: { id: true, name: true } },
						},
					},
				},
			},
		},
	})) as CheckoutBooking | null;

	if (!booking) {
		throw new AppError(httpStatus.NOT_FOUND, "Booking not found.");
	}

	if (booking.studentId !== user.userId) {
		throw new AppError(
			httpStatus.FORBIDDEN,
			"You can only pay for your own bookings.",
		);
	}

	if (booking.status !== BookingStatus.APPROVED) {
		throw new AppError(
			httpStatus.BAD_REQUEST,
			`Only approved bookings can be paid. This booking is ${booking.status}.`,
		);
	}

	if (booking.paymentDeadline && booking.paymentDeadline <= new Date()) {
		// Defensive: expireOverdueBookings above should already have caught this.
		throw new AppError(
			httpStatus.CONFLICT,
			"The 24-hour payment window for this booking has expired.",
		);
	}

	if (!config.stripe_secret_key) {
		throw new AppError(
			httpStatus.SERVICE_UNAVAILABLE,
			"Stripe payments are not configured on the server.",
		);
	}

	const amountNumber = Number(booking.totalAmount);
	const unitAmount = Math.round(amountNumber * 100);
	const hostelName = booking.seat.room.hostel.name;
	const productName = `SeatLagbe booking - ${hostelName} (Seat ${booking.seat.label}, Room ${booking.seat.room.roomNumber})`;

	let session: Stripe.Checkout.Session;

	try {
		session = await stripe.checkout.sessions.create({
			mode: "payment",
			line_items: [
				{
					price_data: {
						currency: "usd",
						product_data: {
							name: productName,
							description: `First month rent + admission fee. Booking ${booking.id}`,
						},
						unit_amount: unitAmount,
					},
					quantity: 1,
				},
			],
			metadata: {
				bookingId: booking.id,
				studentId: user.userId,
			},
			client_reference_id: booking.id,
			success_url: `${config.client_url}/payment/success?bookingId=${encodeURIComponent(booking.id)}&session_id={CHECKOUT_SESSION_ID}`,
			cancel_url: `${config.client_url}/payment/cancel?bookingId=${encodeURIComponent(booking.id)}`,
		});
	} catch (error) {
		if (!config.is_production) {
			console.error("Stripe checkout session creation failed", error);
		}
		throw new AppError(
			httpStatus.BAD_GATEWAY,
			"Unable to create a Stripe checkout session. Please try again.",
		);
	}

	if (!session.url || !session.id) {
		throw new AppError(
			httpStatus.BAD_GATEWAY,
			"Stripe did not return a checkout URL.",
		);
	}

	const payment = await prisma.$transaction(async (tx) => {
		// Re-check under the shared seat -> booking lock order: the booking
		// could have been cancelled, expired or paid while Stripe was creating
		// the session.
		await lockSeatRow(tx, booking.seat.id);
		await lockBookingRow(tx, booking.id);

		const current = await tx.booking.findUnique({
			where: { id: booking.id },
			select: { status: true, paymentDeadline: true },
		});

		if (
			!current ||
			current.status !== BookingStatus.APPROVED ||
			current.paymentDeadline === null
		) {
			throw new AppError(
				httpStatus.CONFLICT,
				"This booking is no longer awaiting payment. Please refresh and try again.",
			);
		}

		if (current.paymentDeadline <= new Date()) {
			throw new AppError(
				httpStatus.CONFLICT,
				"The 24-hour payment window for this booking has expired.",
			);
		}

		const created = await tx.payment.create({
			data: {
				bookingId: booking.id,
				amount: booking.totalAmount,
				currency: "usd",
				status: PaymentStatus.PENDING,
				stripeSessionId: session.id,
			},
			include: paymentInclude,
		});

		await tx.booking.update({
			where: { id: booking.id },
			data: { paymentStatus: PaymentStatus.PENDING },
		});

		return created;
	});

	return {
		url: session.url,
		sessionId: session.id,
		paymentId: payment.id,
		bookingId: booking.id,
		payment,
	};
};

const verifyAndHandleWebhook = async (
	rawBody: Buffer | string,
	signature: string | undefined,
) => {
	if (!signature) {
		throw new AppError(
			httpStatus.BAD_REQUEST,
			"Missing Stripe webhook signature.",
		);
	}

	if (!config.stripe_webhook_secret) {
		throw new AppError(
			httpStatus.SERVICE_UNAVAILABLE,
			"Stripe webhook verification is not configured on the server.",
		);
	}

	let event: Stripe.Event;

	try {
		event = stripe.webhooks.constructEvent(
			rawBody,
			signature,
			config.stripe_webhook_secret,
		);
	} catch {
		throw new AppError(
			httpStatus.BAD_REQUEST,
			"Invalid Stripe webhook signature.",
		);
	}

	return handleWebhookEvent(event);
};

const handleWebhookEvent = async (event: Stripe.Event) => {
	if (event.type === "checkout.session.expired") {
		const session = event.data.object as Stripe.Checkout.Session;

		await prisma.payment.updateMany({
			where: {
				stripeSessionId: session.id,
				status: PaymentStatus.PENDING,
			},
			data: { status: PaymentStatus.FAILED },
		});

		return {
			received: true,
			type: event.type,
			processed: true,
		};
	}

	if (event.type !== "checkout.session.completed") {
		return {
			received: true,
			type: event.type,
			processed: false,
			ignored: true,
		};
	}

	const session = event.data.object as Stripe.Checkout.Session;

	const initialPayment = await prisma.payment.findUnique({
		where: { stripeSessionId: session.id },
		select: {
			id: true,
			bookingId: true,
			booking: { select: { seatId: true } },
		},
	});

	// Unknown session: acknowledge the event so Stripe does not retry forever.
	if (!initialPayment) {
		return {
			received: true,
			type: event.type,
			processed: false,
			reason: "Unknown checkout session.",
		};
	}

	const paymentIntentId =
		typeof session.payment_intent === "string"
			? session.payment_intent
			: (session.payment_intent?.id ?? null);

	try {
		const result = await prisma.$transaction(async (tx) => {
			// Fixed lock order used everywhere: seat first, then booking.
			await lockSeatRow(tx, initialPayment.booking.seatId);
			await lockBookingRow(tx, initialPayment.bookingId);

			const payment = await tx.payment.findUnique({
				where: { id: initialPayment.id },
				select: {
					id: true,
					bookingId: true,
					status: true,
					paidAt: true,
					booking: {
						select: {
							id: true,
							seatId: true,
							status: true,
							paymentStatus: true,
						},
					},
				},
			});

			if (!payment) {
				return {
					processed: false,
					reason: "Payment record no longer exists.",
				};
			}

			if (payment.status === PaymentStatus.SUCCEEDED) {
				return { processed: false, idempotent: true };
			}

			const now = new Date();

			await tx.payment.update({
				where: { id: payment.id },
				data: {
					status: PaymentStatus.SUCCEEDED,
					paidAt: payment.paidAt ?? now,
					stripePaymentIntentId: paymentIntentId,
				},
			});

			// Another checkout session may already have paid this booking.
			if (payment.booking.status === BookingStatus.PAID) {
				return { processed: true, idempotent: true };
			}

			// The session was paid after the 24h window expired or after the
			// booking was cancelled/rejected. The money is recorded on the
			// Payment row, but the booking is not revived and the seat is not
			// occupied. (Refunds are explicitly out of scope in the SRS.)
			if (payment.booking.status !== BookingStatus.APPROVED) {
				return {
					processed: true,
					idempotent: false,
					ignoredBookingStatus: payment.booking.status,
				};
			}

			// APPROVED -> PAID, paymentStatus -> PAID, seat -> OCCUPIED.
			await tx.seat.update({
				where: { id: payment.booking.seatId },
				data: { status: SeatStatus.OCCUPIED },
			});

			await tx.booking.update({
				where: { id: payment.booking.id },
				data: {
					status: BookingStatus.PAID,
					paymentStatus: PaymentStatus.SUCCEEDED,
					paymentDeadline: null,
				},
			});

			return { processed: true, idempotent: false };
		});

		return {
			received: true,
			type: event.type,
			...result,
		};
	} catch (error) {
		if (
			error instanceof Prisma.PrismaClientKnownRequestError &&
			error.code === "P2002"
		) {
			// A duplicated payment intent/session (Stripe retry) is treated as
			// an already-processed delivery.
			return {
				received: true,
				type: event.type,
				processed: false,
				idempotent: true,
			};
		}
		throw error;
	}
};

type ListPaymentScope = {
	where: Prisma.PaymentWhereInput;
	query: IPaymentListQuery;
	scopeForRevenue: Prisma.PaymentWhereInput;
};

const listPayments = async ({
	where,
	query,
	scopeForRevenue,
}: ListPaymentScope) => {
	const { page, limit, skip, take } = getPagination(query, 20, 100);

	const listWhere: Prisma.PaymentWhereInput = {
		...where,
		...(query.status ? { status: query.status } : {}),
	};

	const [payments, total, revenueAggregate] = await Promise.all([
		prisma.payment.findMany({
			where: listWhere,
			include: paymentInclude,
			orderBy: { createdAt: "desc" },
			skip,
			take,
		}),
		prisma.payment.count({ where: listWhere }),
		prisma.payment.aggregate({
			where: {
				...scopeForRevenue,
				status: PaymentStatus.SUCCEEDED,
			},
			_sum: { amount: true },
		}),
	]);

	return {
		data: payments,
		meta: {
			...buildMeta(page, limit, total),
			totalRevenue: Number(revenueAggregate._sum.amount ?? 0),
		},
	};
};

const getMyPayments = async (user: IRequestUser, query: IPaymentListQuery) => {
	return listPayments({
		where: { booking: { studentId: user.userId } },
		scopeForRevenue: { booking: { studentId: user.userId } },
		query,
	});
};

const getManagerPayments = async (
	user: IRequestUser,
	query: IPaymentListQuery,
) => {
	const scope: Prisma.PaymentWhereInput = {
		booking: { seat: { room: { hostel: { managerId: user.userId } } } },
	};

	return listPayments({
		where: scope,
		scopeForRevenue: scope,
		query,
	});
};

const getAdminPayments = async (query: IPaymentListQuery) => {
	return listPayments({
		where: {},
		scopeForRevenue: {},
		query,
	});
};

export const PaymentService = {
	createCheckoutSession,
	verifyAndHandleWebhook,
	handleWebhookEvent,
	getMyPayments,
	getManagerPayments,
	getAdminPayments,
};
