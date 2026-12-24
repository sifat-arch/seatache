import { addMonths } from "date-fns";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import app from "../src/app";
import { stripe } from "../src/app/lib/stripe";
import {
	BookingStatus,
	PaymentStatus,
	Role,
	SeatStatus,
} from "../src/generated/prisma/enums";
import {
	createBookingViaApi,
	createHostelTree,
	createUser,
	login,
	prisma,
	resetDb,
} from "./helpers";

const WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET as string;

const setupWorld = async (capacity = 3) => {
	const admin = await createUser({
		email: "admin@test.com",
		name: "Admin",
		role: Role.ADMIN,
	});
	const manager = await createUser({
		email: "manager@test.com",
		name: "Manager",
		role: Role.MANAGER,
	});
	const otherManager = await createUser({
		email: "other.manager@test.com",
		name: "Other Manager",
		role: Role.MANAGER,
	});
	const student1 = await createUser({
		email: "student1@test.com",
		name: "Student One",
	});
	const student2 = await createUser({
		email: "student2@test.com",
		name: "Student Two",
	});
	const student3 = await createUser({
		email: "student3@test.com",
		name: "Student Three",
	});

	const tree = await createHostelTree({
		managerId: manager.id,
		name: "Main Test Hostel",
		monthlyRent: 5000,
		admissionFee: 100,
		capacity,
	});

	const otherTree = await createHostelTree({
		managerId: otherManager.id,
		name: "Other Test Hostel",
		monthlyRent: 4000,
		admissionFee: 50,
		capacity: 2,
	});

	const adminSession = await login("admin@test.com");
	const managerSession = await login("manager@test.com");
	const otherManagerSession = await login("other.manager@test.com");
	const student1Session = await login("student1@test.com");
	const student2Session = await login("student2@test.com");
	const student3Session = await login("student3@test.com");

	return {
		admin,
		manager,
		otherManager,
		student1,
		student2,
		student3,
		tree,
		otherTree,
		adminSession,
		managerSession,
		otherManagerSession,
		student1Session,
		student2Session,
		student3Session,
	};
};

const buildCheckoutCompletedEvent = (input: {
	eventId: string;
	sessionId: string;
	bookingId: string;
	paymentIntentId?: string;
}) => ({
	id: input.eventId,
	object: "event",
	api_version: "2024-06-20",
	created: Math.floor(Date.now() / 1000),
	livemode: false,
	pending_webhooks: 1,
	request: { id: null, idempotency_key: null },
	type: "checkout.session.completed",
	data: {
		object: {
			id: input.sessionId,
			object: "checkout.session",
			payment_intent: input.paymentIntentId ?? "pi_test_default",
			client_reference_id: input.bookingId,
			metadata: { bookingId: input.bookingId },
			payment_status: "paid",
			status: "complete",
		},
	},
});

const signStripePayload = (payload: string) =>
	stripe.webhooks.generateTestHeaderString({
		payload,
		secret: WEBHOOK_SECRET,
	});

const sendWebhook = async (payload: string, signature: string) => {
	// Important: send the payload as a raw string, not a Buffer. When the
	// Content-Type is application/json, supertest JSON-serialises a Buffer
	// into `{"type":"Buffer","data":[...]}`, which changes the signed bytes.
	return request(app)
		.post("/api/v1/payments/webhook")
		.set("Content-Type", "application/json")
		.set("stripe-signature", signature)
		.send(payload);
};

describe("Bookings and payments", () => {
	beforeEach(async () => {
		await resetDb();
	});

	it("runs the guarded booking state machine with ownership, auto-rejection and invalid-transition checks", async () => {
		const world = await setupWorld(3);
		const [seatA, seatB, seatC] = world.tree.seats;

		const moveInString = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000)
			.toISOString()
			.slice(0, 10);
		const moveIn = new Date(moveInString);

		// Apply: price snapshot and dates computed on the server.
		const apply1 = await createBookingViaApi(
			world.student1Session.auth,
			seatA.id,
			{
				moveInDate: moveInString,
				durationMonths: 6,
				note: "Ground floor if possible",
			},
		);
		expect(apply1.status).toBe(201);
		expect(apply1.body.data).toMatchObject({
			studentId: world.student1.id,
			seatId: seatA.id,
			status: BookingStatus.PENDING,
			paymentStatus: PaymentStatus.UNPAID,
			durationMonths: 6,
			note: "Ground floor if possible",
			paymentDeadline: null,
		});
		expect(Number(apply1.body.data.monthlyRentSnapshot)).toBe(5000);
		expect(Number(apply1.body.data.admissionFeeSnapshot)).toBe(100);
		expect(Number(apply1.body.data.totalAmount)).toBe(5100);
		expect(new Date(apply1.body.data.endDate).toISOString()).toBe(
			addMonths(moveIn, 6).toISOString(),
		);
		const booking1Id = apply1.body.data.id as string;

		// One active booking per student (PENDING counts as active).
		const secondApplySameStudent = await createBookingViaApi(
			world.student1Session.auth,
			seatB.id,
		);
		expect(secondApplySameStudent.status).toBe(409);
		expect(secondApplySameStudent.body.message).toMatch(/active booking/i);

		// Another student may apply for the same seat while it is pending.
		const apply2 = await createBookingViaApi(
			world.student2Session.auth,
			seatA.id,
		);
		expect(apply2.status).toBe(201);
		const booking2Id = apply2.body.data.id as string;

		// Validation: past move-in date, out-of-range duration and unknown fields.
		const pastDate = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000)
			.toISOString()
			.slice(0, 10);
		const pastApply = await createBookingViaApi(
			world.student3Session.auth,
			seatB.id,
			{ moveInDate: pastDate },
		);
		expect(pastApply.status).toBe(400);
		expect(pastApply.body.errors[0].path).toBe("moveInDate");

		const badDuration = await request(app)
			.post("/api/v1/bookings")
			.set(world.student3Session.auth)
			.send({
				seatId: seatB.id,
				moveInDate: moveInString,
				durationMonths: 13,
			});
		expect(badDuration.status).toBe(400);
		expect(badDuration.body.errors[0].path).toBe("durationMonths");

		const extraField = await request(app)
			.post("/api/v1/bookings")
			.set(world.student3Session.auth)
			.send({
				seatId: seatB.id,
				moveInDate: moveInString,
				durationMonths: 3,
				status: BookingStatus.PAID,
			});
		expect(extraField.status).toBe(400);

		// Owner edits a pending application.
		const newMoveInString = new Date(Date.now() + 20 * 24 * 60 * 60 * 1000)
			.toISOString()
			.slice(0, 10);
		const newMoveIn = new Date(newMoveInString);
		const edit = await request(app)
			.patch(`/api/v1/bookings/${booking1Id}`)
			.set(world.student1Session.auth)
			.send({
				moveInDate: newMoveInString,
				note: "Updated note",
			});
		expect(edit.status).toBe(200);
		expect(edit.body.data.note).toBe("Updated note");
		expect(new Date(edit.body.data.moveInDate).toISOString()).toBe(
			newMoveIn.toISOString(),
		);
		expect(new Date(edit.body.data.endDate).toISOString()).toBe(
			addMonths(newMoveIn, 6).toISOString(),
		);

		const editByOther = await request(app)
			.patch(`/api/v1/bookings/${booking1Id}`)
			.set(world.student2Session.auth)
			.send({ note: "Not mine" });
		expect(editByOther.status).toBe(403);

		const editEmpty = await request(app)
			.patch(`/api/v1/bookings/${booking1Id}`)
			.set(world.student1Session.auth)
			.send({});
		expect(editEmpty.status).toBe(400);

		// Role and ownership checks for approval.
		const studentApprove = await request(app)
			.patch(`/api/v1/bookings/${booking1Id}/approve`)
			.set(world.student1Session.auth);
		expect(studentApprove.status).toBe(403);

		const otherManagerApprove = await request(app)
			.patch(`/api/v1/bookings/${booking1Id}/approve`)
			.set(world.otherManagerSession.auth);
		expect(otherManagerApprove.status).toBe(403);

		// Manager approves: seat RESERVED, deadline set, other PENDING auto-rejected.
		const beforeApproval = Date.now();
		const approve1 = await request(app)
			.patch(`/api/v1/bookings/${booking1Id}/approve`)
			.set(world.managerSession.auth);
		expect(approve1.status).toBe(200);
		expect(approve1.body.data.status).toBe(BookingStatus.APPROVED);
		expect(approve1.body.data.reviewedById).toBe(world.manager.id);
		expect(approve1.body.data.reviewedAt).toBeTruthy();
		expect(approve1.body.data.paymentDeadline).toBeTruthy();
		const deadlineMs = new Date(approve1.body.data.paymentDeadline).getTime();
		expect(deadlineMs).toBeGreaterThan(beforeApproval + 23 * 60 * 60 * 1000);
		expect(deadlineMs).toBeLessThan(Date.now() + 25 * 60 * 60 * 1000);

		const reservedSeat = await prisma.seat.findUniqueOrThrow({
			where: { id: seatA.id },
		});
		expect(reservedSeat.status).toBe(SeatStatus.RESERVED);

		const autoRejected = await request(app)
			.get(`/api/v1/bookings/${booking2Id}`)
			.set(world.student2Session.auth);
		expect(autoRejected.status).toBe(200);
		expect(autoRejected.body.data.status).toBe(BookingStatus.REJECTED);
		expect(autoRejected.body.data.rejectionReason).toBe(
			"Seat booked by another student",
		);
		expect(autoRejected.body.data.reviewedById).toBe(world.manager.id);

		const approveAutoRejected = await request(app)
			.patch(`/api/v1/bookings/${booking2Id}/approve`)
			.set(world.managerSession.auth);
		expect(approveAutoRejected.status).toBe(409);
		expect(approveAutoRejected.body.message).toMatch(
			/just booked by another student/i,
		);

		// Invalid transitions after approval.
		const editAfterApproval = await request(app)
			.patch(`/api/v1/bookings/${booking1Id}`)
			.set(world.student1Session.auth)
			.send({ note: "Too late" });
		expect(editAfterApproval.status).toBe(400);

		const completeBeforePayment = await request(app)
			.patch(`/api/v1/bookings/${booking1Id}/complete`)
			.set(world.managerSession.auth);
		expect(completeBeforePayment.status).toBe(400);

		const rejectApproved = await request(app)
			.patch(`/api/v1/bookings/${booking1Id}/reject`)
			.set(world.managerSession.auth)
			.send({ reason: "Too late to reject" });
		expect(rejectApproved.status).toBe(400);

		// Student cancels approved booking: seat AVAILABLE again.
		const cancelApproved = await request(app)
			.patch(`/api/v1/bookings/${booking1Id}/cancel`)
			.set(world.student1Session.auth);
		expect(cancelApproved.status).toBe(200);
		expect(cancelApproved.body.data.status).toBe(BookingStatus.CANCELLED);

		const availableAgain = await prisma.seat.findUniqueOrThrow({
			where: { id: seatA.id },
		});
		expect(availableAgain.status).toBe(SeatStatus.AVAILABLE);

		const cancelAgain = await request(app)
			.patch(`/api/v1/bookings/${booking1Id}/cancel`)
			.set(world.student1Session.auth);
		expect(cancelAgain.status).toBe(400);

		const approveCancelled = await request(app)
			.patch(`/api/v1/bookings/${booking1Id}/approve`)
			.set(world.managerSession.auth);
		expect(approveCancelled.status).toBe(400);

		// Student2 can re-apply after the earlier auto-rejection.
		const reapply = await createBookingViaApi(
			world.student2Session.auth,
			seatA.id,
		);
		expect(reapply.status).toBe(201);
		const reapplyId = reapply.body.data.id as string;

		// Reject requires a non-empty reason and correct ownership.
		const invalidReject = await request(app)
			.patch(`/api/v1/bookings/${reapplyId}/reject`)
			.set(world.managerSession.auth)
			.send({ reason: "" });
		expect(invalidReject.status).toBe(400);

		const rejectByOtherManager = await request(app)
			.patch(`/api/v1/bookings/${reapplyId}/reject`)
			.set(world.otherManagerSession.auth)
			.send({ reason: "Not my hostel" });
		expect(rejectByOtherManager.status).toBe(403);

		const reject = await request(app)
			.patch(`/api/v1/bookings/${reapplyId}/reject`)
			.set(world.managerSession.auth)
			.send({ reason: "Room is reserved for a scholarship student" });
		expect(reject.status).toBe(200);
		expect(reject.body.data.status).toBe(BookingStatus.REJECTED);
		expect(reject.body.data.rejectionReason).toBe(
			"Room is reserved for a scholarship student",
		);

		const rejectAgain = await request(app)
			.patch(`/api/v1/bookings/${reapplyId}/reject`)
			.set(world.managerSession.auth)
			.send({ reason: "Again" });
		expect(rejectAgain.status).toBe(400);

		// PENDING -> CANCELLED keeps the seat AVAILABLE.
		const apply3 = await createBookingViaApi(
			world.student1Session.auth,
			seatB.id,
		);
		expect(apply3.status).toBe(201);
		const cancelPending = await request(app)
			.patch(`/api/v1/bookings/${apply3.body.data.id}/cancel`)
			.set(world.student1Session.auth);
		expect(cancelPending.status).toBe(200);
		expect(cancelPending.body.data.status).toBe(BookingStatus.CANCELLED);

		const seatBAfterCancel = await prisma.seat.findUniqueOrThrow({
			where: { id: seatB.id },
		});
		expect(seatBAfterCancel.status).toBe(SeatStatus.AVAILABLE);

		const cancelPendingByOther = await request(app)
			.patch(`/api/v1/bookings/${apply3.body.data.id}/cancel`)
			.set(world.student2Session.auth);
		expect(cancelPendingByOther.status).toBe(403);

		// Admin can perform the same transitions.
		const applyAdmin = await createBookingViaApi(
			world.student3Session.auth,
			seatC.id,
		);
		expect(applyAdmin.status).toBe(201);
		const adminApprove = await request(app)
			.patch(`/api/v1/bookings/${applyAdmin.body.data.id}/approve`)
			.set(world.adminSession.auth);
		expect(adminApprove.status).toBe(200);
		expect(adminApprove.body.data.status).toBe(BookingStatus.APPROVED);
		expect(adminApprove.body.data.reviewedById).toBe(world.admin.id);

		// View access: owner, owning manager and admin only.
		const viewAsStudent3 = await request(app)
			.get(`/api/v1/bookings/${apply3.body.data.id}`)
			.set(world.student3Session.auth);
		expect(viewAsStudent3.status).toBe(403);

		const viewAsOtherManager = await request(app)
			.get(`/api/v1/bookings/${applyAdmin.body.data.id}`)
			.set(world.otherManagerSession.auth);
		expect(viewAsOtherManager.status).toBe(403);

		const viewAsOwningManager = await request(app)
			.get(`/api/v1/bookings/${applyAdmin.body.data.id}`)
			.set(world.managerSession.auth);
		expect(viewAsOwningManager.status).toBe(200);
		expect(viewAsOwningManager.body.data.payments).toBeInstanceOf(Array);

		const viewAsAdmin = await request(app)
			.get(`/api/v1/bookings/${applyAdmin.body.data.id}`)
			.set(world.adminSession.auth);
		expect(viewAsAdmin.status).toBe(200);

		// Manager inbox only shows own hostels; admin sees all.
		const managerList = await request(app)
			.get("/api/v1/bookings/manager?page=1&limit=10")
			.set(world.managerSession.auth);
		expect(managerList.status).toBe(200);
		expect(
			managerList.body.data.every(
				(booking: { seat: { room: { hostelId: string } } }) =>
					booking.seat.room.hostelId === world.tree.hostel.id,
			),
		).toBe(true);

		const otherManagerList = await request(app)
			.get("/api/v1/bookings/manager")
			.set(world.otherManagerSession.auth);
		expect(otherManagerList.status).toBe(200);
		expect(otherManagerList.body.data).toHaveLength(0);

		const adminList = await request(app)
			.get("/api/v1/admin/bookings?page=1&limit=5")
			.set(world.adminSession.auth);
		expect(adminList.status).toBe(200);
		expect(adminList.body.meta.total).toBeGreaterThanOrEqual(5);
		expect(adminList.body.meta.limit).toBe(5);

		const adminListFiltered = await request(app)
			.get("/api/v1/admin/bookings?status=APPROVED")
			.set(world.adminSession.auth);
		expect(adminListFiltered.status).toBe(200);
		expect(
			adminListFiltered.body.data.every(
				(booking: { status: string }) => booking.status === "APPROVED",
			),
		).toBe(true);

		const invalidListQuery = await request(app)
			.get("/api/v1/admin/bookings?status=UNKNOWN")
			.set(world.adminSession.auth);
		expect(invalidListQuery.status).toBe(400);
	});

	it("creates a Stripe Checkout session, verifies the raw webhook, is idempotent and frees seats on completion", async () => {
		const world = await setupWorld(2);
		const [seatA] = world.tree.seats;

		const apply1 = await createBookingViaApi(
			world.student1Session.auth,
			seatA.id,
		);
		const apply2 = await createBookingViaApi(
			world.student2Session.auth,
			seatA.id,
		);
		expect(apply1.status).toBe(201);
		expect(apply2.status).toBe(201);
		const bookingId = apply1.body.data.id as string;

		const checkoutSpy = vi
			.spyOn(stripe.checkout.sessions, "create")
			.mockResolvedValue({
				id: "cs_test_payment_001",
				url: "https://checkout.stripe.test/session/cs_test_payment_001",
			} as never);

		const checkoutWhilePending = await request(app)
			.post("/api/v1/payments/create-checkout-session")
			.set(world.student1Session.auth)
			.send({ bookingId });
		expect(checkoutWhilePending.status).toBe(400);

		const approve = await request(app)
			.patch(`/api/v1/bookings/${bookingId}/approve`)
			.set(world.managerSession.auth);
		expect(approve.status).toBe(200);

		const notOwnerCheckout = await request(app)
			.post("/api/v1/payments/create-checkout-session")
			.set(world.student2Session.auth)
			.send({ bookingId });
		expect(notOwnerCheckout.status).toBe(403);

		const invalidCheckoutBody = await request(app)
			.post("/api/v1/payments/create-checkout-session")
			.set(world.student1Session.auth)
			.send({});
		expect(invalidCheckoutBody.status).toBe(400);

		const checkout = await request(app)
			.post("/api/v1/payments/create-checkout-session")
			.set(world.student1Session.auth)
			.send({ bookingId });

		expect(checkout.status).toBe(201);
		expect(checkout.body.data).toMatchObject({
			url: "https://checkout.stripe.test/session/cs_test_payment_001",
			sessionId: "cs_test_payment_001",
			bookingId,
		});
		expect(checkout.body.data.paymentId).toBeTruthy();
		expect(checkout.body.data.payment.status).toBe(PaymentStatus.PENDING);
		expect(Number(checkout.body.data.payment.amount)).toBe(5100);

		expect(checkoutSpy).toHaveBeenCalledTimes(1);
		const sessionArgs = checkoutSpy.mock.calls[0][0] as {
			mode: string;
			line_items: {
				price_data: { currency: string; unit_amount: number };
				quantity: number;
			}[];
			metadata: { bookingId: string; studentId: string };
			success_url: string;
			cancel_url: string;
		};
		expect(sessionArgs.mode).toBe("payment");
		expect(sessionArgs.line_items[0].price_data.currency).toBe("usd");
		expect(sessionArgs.line_items[0].price_data.unit_amount).toBe(510000);
		expect(sessionArgs.line_items[0].quantity).toBe(1);
		expect(sessionArgs.metadata).toEqual({
			bookingId,
			studentId: world.student1.id,
		});
		expect(sessionArgs.success_url).toContain("/payment/success");
		expect(sessionArgs.success_url).toContain("bookingId=");
		expect(sessionArgs.cancel_url).toContain("/payment/cancel");

		const eventPayload = JSON.stringify(
			buildCheckoutCompletedEvent({
				eventId: "evt_test_completed_001",
				sessionId: "cs_test_payment_001",
				bookingId,
				paymentIntentId: "pi_test_payment_001",
			}),
		);

		// Invalid signature: rejected and nothing changes.
		const badSignatureResponse = await sendWebhook(
			eventPayload,
			"t=123456,v1=not-a-valid-signature",
		);
		expect(badSignatureResponse.status).toBe(400);
		expect(badSignatureResponse.body.message).toMatch(/signature/i);

		const stillApproved = await prisma.booking.findUniqueOrThrow({
			where: { id: bookingId },
		});
		expect(stillApproved.status).toBe(BookingStatus.APPROVED);
		expect(stillApproved.paymentStatus).toBe(PaymentStatus.PENDING);

		const missingSignature = await request(app)
			.post("/api/v1/payments/webhook")
			.set("Content-Type", "application/json")
			.send(eventPayload);
		expect(missingSignature.status).toBe(400);

		const signature = signStripePayload(eventPayload);
		const webhook = await sendWebhook(eventPayload, signature);
		expect(webhook.status).toBe(200);
		expect(webhook.body.data).toMatchObject({
			received: true,
			processed: true,
			idempotent: false,
		});

		const paidBooking = await prisma.booking.findUniqueOrThrow({
			where: { id: bookingId },
			include: { seat: true, payments: true },
		});
		expect(paidBooking.status).toBe(BookingStatus.PAID);
		expect(paidBooking.paymentStatus).toBe(PaymentStatus.SUCCEEDED);
		expect(paidBooking.seat.status).toBe(SeatStatus.OCCUPIED);
		expect(paidBooking.payments).toHaveLength(1);
		expect(paidBooking.payments[0].status).toBe(PaymentStatus.SUCCEEDED);
		expect(paidBooking.payments[0].stripePaymentIntentId).toBe(
			"pi_test_payment_001",
		);
		expect(paidBooking.payments[0].paidAt).toBeTruthy();
		const firstPaidAt = paidBooking.payments[0].paidAt?.getTime();

		// Competing application was auto-rejected when the booking was approved.
		const competing = await prisma.booking.findUniqueOrThrow({
			where: { id: apply2.body.data.id },
		});
		expect(competing.status).toBe(BookingStatus.REJECTED);
		expect(competing.rejectionReason).toBe("Seat booked by another student");

		// Duplicate delivery is a no-op.
		const replay = await sendWebhook(eventPayload, signature);
		expect(replay.status).toBe(200);
		expect(replay.body.data).toMatchObject({
			received: true,
			processed: false,
			idempotent: true,
		});

		const afterReplay = await prisma.booking.findUniqueOrThrow({
			where: { id: bookingId },
			include: { payments: true, seat: true },
		});
		expect(afterReplay.payments).toHaveLength(1);
		expect(afterReplay.payments[0].paidAt?.getTime()).toBe(firstPaidAt);
		expect(afterReplay.seat.status).toBe(SeatStatus.OCCUPIED);

		// Unknown session: acknowledged but ignored.
		const unknownPayload = JSON.stringify(
			buildCheckoutCompletedEvent({
				eventId: "evt_test_unknown",
				sessionId: "cs_test_unknown_session",
				bookingId,
				paymentIntentId: "pi_test_unknown",
			}),
		);
		const unknown = await sendWebhook(
			unknownPayload,
			signStripePayload(unknownPayload),
		);
		expect(unknown.status).toBe(200);
		expect(unknown.body.data.processed).toBe(false);

		// PAID booking cannot be paid again or cancelled by the student.
		const checkoutPaid = await request(app)
			.post("/api/v1/payments/create-checkout-session")
			.set(world.student1Session.auth)
			.send({ bookingId });
		expect(checkoutPaid.status).toBe(400);

		const cancelPaid = await request(app)
			.patch(`/api/v1/bookings/${bookingId}/cancel`)
			.set(world.student1Session.auth);
		expect(cancelPaid.status).toBe(400);

		// Payment lists: student own, manager own hostels, admin all + revenue.
		const myPayments = await request(app)
			.get("/api/v1/payments/my?status=SUCCEEDED")
			.set(world.student1Session.auth);
		expect(myPayments.status).toBe(200);
		expect(myPayments.body.data).toHaveLength(1);
		expect(Number(myPayments.body.meta.totalRevenue)).toBe(5100);

		const managerPayments = await request(app)
			.get("/api/v1/payments/manager")
			.set(world.managerSession.auth);
		expect(managerPayments.status).toBe(200);
		expect(managerPayments.body.data).toHaveLength(1);
		expect(Number(managerPayments.body.meta.totalRevenue)).toBe(5100);

		const otherManagerPayments = await request(app)
			.get("/api/v1/payments/manager")
			.set(world.otherManagerSession.auth);
		expect(otherManagerPayments.status).toBe(200);
		expect(otherManagerPayments.body.data).toHaveLength(0);
		expect(Number(otherManagerPayments.body.meta.totalRevenue)).toBe(0);

		const managerAdminPayments = await request(app)
			.get("/api/v1/admin/payments")
			.set(world.managerSession.auth);
		expect(managerAdminPayments.status).toBe(403);

		const adminPayments = await request(app)
			.get("/api/v1/admin/payments?status=SUCCEEDED&page=1&limit=10")
			.set(world.adminSession.auth);
		expect(adminPayments.status).toBe(200);
		expect(adminPayments.body.data).toHaveLength(1);
		expect(adminPayments.body.meta.total).toBe(1);
		expect(Number(adminPayments.body.meta.totalRevenue)).toBe(5100);
		expect(adminPayments.body.data[0].booking.student.email).toBe(
			"student1@test.com",
		);

		const invalidPaymentQuery = await request(app)
			.get("/api/v1/payments/my?status=NOPE")
			.set(world.student1Session.auth);
		expect(invalidPaymentQuery.status).toBe(400);

		// PAID -> COMPLETED frees the seat and the student can apply again.
		const complete = await request(app)
			.patch(`/api/v1/bookings/${bookingId}/complete`)
			.set(world.managerSession.auth);
		expect(complete.status).toBe(200);
		expect(complete.body.data.status).toBe(BookingStatus.COMPLETED);

		const freedSeat = await prisma.seat.findUniqueOrThrow({
			where: { id: seatA.id },
		});
		expect(freedSeat.status).toBe(SeatStatus.AVAILABLE);

		const completeAgain = await request(app)
			.patch(`/api/v1/bookings/${bookingId}/complete`)
			.set(world.managerSession.auth);
		expect(completeAgain.status).toBe(400);

		const reapplyAfterCompletion = await createBookingViaApi(
			world.student1Session.auth,
			seatA.id,
		);
		expect(reapplyAfterCompletion.status).toBe(201);
		expect(reapplyAfterCompletion.body.data.status).toBe(BookingStatus.PENDING);
	});

	it("lazily expires overdue approvals, fails pending payments and does not revive expired bookings on a late webhook", async () => {
		const world = await setupWorld(2);
		const [seatA] = world.tree.seats;

		const apply1 = await createBookingViaApi(
			world.student1Session.auth,
			seatA.id,
		);
		const apply2 = await createBookingViaApi(
			world.student2Session.auth,
			seatA.id,
		);
		expect(apply1.status).toBe(201);
		expect(apply2.status).toBe(201);
		const bookingId = apply1.body.data.id as string;

		const approve = await request(app)
			.patch(`/api/v1/bookings/${bookingId}/approve`)
			.set(world.managerSession.auth);
		expect(approve.status).toBe(200);

		vi.spyOn(stripe.checkout.sessions, "create").mockResolvedValue({
			id: "cs_test_expiring_001",
			url: "https://checkout.stripe.test/session/cs_test_expiring_001",
		} as never);

		const checkout = await request(app)
			.post("/api/v1/payments/create-checkout-session")
			.set(world.student1Session.auth)
			.send({ bookingId });
		expect(checkout.status).toBe(201);

		// Move the deadline into the past to simulate 24 hours elapsing.
		await prisma.booking.update({
			where: { id: bookingId },
			data: { paymentDeadline: new Date(Date.now() - 60_000) },
		});

		// Lazy expiry runs on the next booking read.
		const myBookings = await request(app)
			.get("/api/v1/bookings/my")
			.set(world.student1Session.auth);
		expect(myBookings.status).toBe(200);
		const expiredBooking = myBookings.body.data.find(
			(item: { id: string }) => item.id === bookingId,
		);
		expect(expiredBooking.status).toBe(BookingStatus.EXPIRED);
		expect(expiredBooking.paymentStatus).toBe(PaymentStatus.FAILED);

		const dbBooking = await prisma.booking.findUniqueOrThrow({
			where: { id: bookingId },
			include: { seat: true, payments: true },
		});
		expect(dbBooking.status).toBe(BookingStatus.EXPIRED);
		expect(dbBooking.paymentStatus).toBe(PaymentStatus.FAILED);
		expect(dbBooking.seat.status).toBe(SeatStatus.AVAILABLE);
		expect(dbBooking.payments[0].status).toBe(PaymentStatus.FAILED);

		const checkoutExpired = await request(app)
			.post("/api/v1/payments/create-checkout-session")
			.set(world.student1Session.auth)
			.send({ bookingId });
		expect(checkoutExpired.status).toBe(400);

		const approveExpired = await request(app)
			.patch(`/api/v1/bookings/${bookingId}/approve`)
			.set(world.managerSession.auth);
		expect(approveExpired.status).toBe(400);

		// A late Stripe payment is recorded but never occupies the seat or
		// revives the expired booking.
		const latePayload = JSON.stringify(
			buildCheckoutCompletedEvent({
				eventId: "evt_test_late_payment",
				sessionId: "cs_test_expiring_001",
				bookingId,
				paymentIntentId: "pi_test_late_payment",
			}),
		);
		const lateWebhook = await sendWebhook(
			latePayload,
			signStripePayload(latePayload),
		);
		expect(lateWebhook.status).toBe(200);
		expect(lateWebhook.body.data.processed).toBe(true);

		const afterLateWebhook = await prisma.booking.findUniqueOrThrow({
			where: { id: bookingId },
			include: { seat: true, payments: true },
		});
		expect(afterLateWebhook.status).toBe(BookingStatus.EXPIRED);
		expect(afterLateWebhook.seat.status).toBe(SeatStatus.AVAILABLE);
		expect(afterLateWebhook.payments[0].status).toBe(PaymentStatus.SUCCEEDED);

		// The auto-rejected student can re-apply, and that new application can
		// be approved because the seat was released by expiry.
		const reapply = await createBookingViaApi(
			world.student2Session.auth,
			seatA.id,
		);
		expect(reapply.status).toBe(201);
		const approveCompeting = await request(app)
			.patch(`/api/v1/bookings/${reapply.body.data.id}/approve`)
			.set(world.managerSession.auth);
		expect(approveCompeting.status).toBe(200);
		expect(approveCompeting.body.data.status).toBe(BookingStatus.APPROVED);
	});

	it("serialises concurrent approvals for the same seat so only one wins", async () => {
		const world = await setupWorld(2);
		const [seatA] = world.tree.seats;

		const apply1 = await createBookingViaApi(
			world.student1Session.auth,
			seatA.id,
		);
		const apply2 = await createBookingViaApi(
			world.student2Session.auth,
			seatA.id,
		);
		expect(apply1.status).toBe(201);
		expect(apply2.status).toBe(201);

		const [approval1, approval2] = await Promise.all([
			request(app)
				.patch(`/api/v1/bookings/${apply1.body.data.id}/approve`)
				.set(world.managerSession.auth),
			request(app)
				.patch(`/api/v1/bookings/${apply2.body.data.id}/approve`)
				.set(world.managerSession.auth),
		]);

		const statuses = [approval1.status, approval2.status].sort((a, b) => a - b);
		expect(statuses).toEqual([200, 409]);
		const conflictResponse = approval1.status === 409 ? approval1 : approval2;
		expect(conflictResponse.body.message).toMatch(
			/just booked by another student/i,
		);

		const bookings = await prisma.booking.findMany({
			where: { seatId: seatA.id },
			orderBy: { createdAt: "asc" },
		});
		expect(
			bookings.filter((booking) => booking.status === BookingStatus.APPROVED),
		).toHaveLength(1);
		expect(
			bookings.filter((booking) => booking.status === BookingStatus.REJECTED),
		).toHaveLength(1);
		expect(
			bookings.find((booking) => booking.status === BookingStatus.REJECTED)
				?.rejectionReason,
		).toBe("Seat booked by another student");

		const seat = await prisma.seat.findUniqueOrThrow({
			where: { id: seatA.id },
		});
		expect(seat.status).toBe(SeatStatus.RESERVED);
	});

	it("prevents a student from holding two active bookings under concurrent applications", async () => {
		const world = await setupWorld(3);
		const [seatA, seatB] = world.tree.seats;

		const [applyA, applyB] = await Promise.all([
			createBookingViaApi(world.student1Session.auth, seatA.id),
			createBookingViaApi(world.student1Session.auth, seatB.id),
		]);

		expect([applyA.status, applyB.status].sort((a, b) => a - b)).toEqual([
			201, 409,
		]);
		const conflict = applyA.status === 409 ? applyA : applyB;
		expect(conflict.body.message).toMatch(/active booking/i);

		const activeCount = await prisma.booking.count({
			where: {
				studentId: world.student1.id,
				status: {
					in: [
						BookingStatus.PENDING,
						BookingStatus.APPROVED,
						BookingStatus.PAID,
					],
				},
			},
		});
		expect(activeCount).toBe(1);
	});

	it("cannot delete a hostel or room while a booking is approved, and handles payment expiry event", async () => {
		const world = await setupWorld(2);
		const [seatA, seatB] = world.tree.seats;

		const apply = await createBookingViaApi(
			world.student1Session.auth,
			seatA.id,
		);
		expect(apply.status).toBe(201);
		const bookingId = apply.body.data.id as string;

		const approve = await request(app)
			.patch(`/api/v1/bookings/${bookingId}/approve`)
			.set(world.managerSession.auth);
		expect(approve.status).toBe(200);

		vi.spyOn(stripe.checkout.sessions, "create").mockResolvedValue({
			id: "cs_test_expired_event_001",
			url: "https://checkout.stripe.test/session/cs_test_expired_event_001",
		} as never);

		const checkout = await request(app)
			.post("/api/v1/payments/create-checkout-session")
			.set(world.student1Session.auth)
			.send({ bookingId });
		expect(checkout.status).toBe(201);

		// `checkout.session.expired` marks the pending payment FAILED only.
		const expiredEvent = {
			id: "evt_test_checkout_expired",
			object: "event",
			api_version: "2024-06-20",
			created: Math.floor(Date.now() / 1000),
			livemode: false,
			pending_webhooks: 1,
			request: { id: null, idempotency_key: null },
			type: "checkout.session.expired",
			data: {
				object: {
					id: "cs_test_expired_event_001",
					object: "checkout.session",
				},
			},
		};
		const expiredPayload = JSON.stringify(expiredEvent);
		const expiredResponse = await sendWebhook(
			expiredPayload,
			signStripePayload(expiredPayload),
		);
		expect(expiredResponse.status, JSON.stringify(expiredResponse.body)).toBe(
			200,
		);
		expect(expiredResponse.body.data.processed).toBe(true);

		const payment = await prisma.payment.findUniqueOrThrow({
			where: { stripeSessionId: "cs_test_expired_event_001" },
		});
		expect(payment.status).toBe(PaymentStatus.FAILED);

		const booking = await prisma.booking.findUniqueOrThrow({
			where: { id: bookingId },
		});
		expect(booking.status).toBe(BookingStatus.APPROVED);

		const roomDelete = await request(app)
			.delete(`/api/v1/rooms/${world.tree.room.id}`)
			.set(world.managerSession.auth);
		expect(roomDelete.status).toBe(409);

		const hostelDelete = await request(app)
			.delete(`/api/v1/hostels/${world.tree.hostel.id}`)
			.set(world.managerSession.auth);
		expect(hostelDelete.status).toBe(409);

		// An unauthenticated webhook call with no signature is rejected.
		const noSignature = await request(app)
			.post("/api/v1/payments/webhook")
			.set("Content-Type", "application/json")
			.send(expiredPayload);
		expect(noSignature.status).toBe(400);

		// Ensure a non-payment event is acknowledged but ignored.
		const otherEvent = {
			...expiredEvent,
			id: "evt_test_other",
			type: "customer.created",
		};
		const otherPayload = JSON.stringify(otherEvent);
		const ignored = await sendWebhook(
			otherPayload,
			signStripePayload(otherPayload),
		);
		expect(ignored.status).toBe(200);
		expect(ignored.body.data.ignored).toBe(true);

		// Silence unused variable warning.
		expect(seatB.id).toBeTruthy();
	});
});
