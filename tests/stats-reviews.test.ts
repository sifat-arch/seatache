import { randomUUID } from "node:crypto";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import app from "../src/app";
import {
	BookingStatus,
	PaymentStatus,
	Role,
	SeatStatus,
} from "../src/generated/prisma/enums";
import {
	createApprovedBookingDirect,
	createHostelTree,
	createUser,
	login,
	prisma,
	resetDb,
} from "./helpers";

describe("Dashboard stats and reviews", () => {
	beforeEach(async () => {
		await resetDb();
	});

	it("returns role-scoped student, manager and admin stats with charts and revenue", async () => {
		await createUser({ email: "admin@test.com", role: Role.ADMIN });
		const manager = await createUser({
			email: "manager@test.com",
			role: Role.MANAGER,
		});
		const otherManager = await createUser({
			email: "other.manager@test.com",
			role: Role.MANAGER,
		});
		const student1 = await createUser({ email: "student1@test.com" });
		const student2 = await createUser({ email: "student2@test.com" });
		const student3 = await createUser({ email: "student3@test.com" });
		await createUser({ email: "student4@test.com" });

		const adminSession = await login("admin@test.com");
		const managerSession = await login("manager@test.com");
		const otherManagerSession = await login("other.manager@test.com");
		const student1Session = await login("student1@test.com");
		const student2Session = await login("student2@test.com");

		const main = await createHostelTree({
			managerId: manager.id,
			name: "Main Stats Hostel",
			monthlyRent: 5000,
			admissionFee: 100,
			capacity: 3,
		});
		const other = await createHostelTree({
			managerId: otherManager.id,
			name: "Other Stats Hostel",
			monthlyRent: 4000,
			admissionFee: 50,
			capacity: 2,
		});

		const [mainSeatA, mainSeatB, mainSeatC] = main.seats;
		const [otherSeatA] = other.seats;

		// Main hostel: 1 APPROVED (RESERVED), 1 PAID (OCCUPIED), 1 PENDING.
		await createApprovedBookingDirect({
			studentId: student1.id,
			seatId: mainSeatA.id,
			hostelId: main.hostel.id,
			status: BookingStatus.APPROVED,
			paymentStatus: PaymentStatus.PENDING,
			seatStatus: SeatStatus.RESERVED,
		});

		const paidBooking = await createApprovedBookingDirect({
			studentId: student2.id,
			seatId: mainSeatB.id,
			hostelId: main.hostel.id,
			status: BookingStatus.PAID,
			paymentStatus: PaymentStatus.SUCCEEDED,
			seatStatus: SeatStatus.OCCUPIED,
			paymentDeadline: null,
		});
		await prisma.payment.create({
			data: {
				bookingId: paidBooking.id,
				amount: paidBooking.totalAmount,
				currency: "usd",
				status: PaymentStatus.SUCCEEDED,
				stripeSessionId: `cs_stats_${randomUUID()}`,
				stripePaymentIntentId: `pi_stats_${randomUUID()}`,
				paidAt: new Date(),
			},
		});

		await createApprovedBookingDirect({
			studentId: student3.id,
			seatId: mainSeatC.id,
			hostelId: main.hostel.id,
			status: BookingStatus.PENDING,
			paymentStatus: PaymentStatus.UNPAID,
			paymentDeadline: null,
		});

		// Other manager's hostel: 1 COMPLETED booking with a succeeded payment.
		const completedBooking = await createApprovedBookingDirect({
			studentId: student3.id,
			seatId: otherSeatA.id,
			hostelId: other.hostel.id,
			status: BookingStatus.COMPLETED,
			paymentStatus: PaymentStatus.SUCCEEDED,
			seatStatus: SeatStatus.AVAILABLE,
			paymentDeadline: null,
		});
		await prisma.payment.create({
			data: {
				bookingId: completedBooking.id,
				amount: completedBooking.totalAmount,
				currency: "usd",
				status: PaymentStatus.SUCCEEDED,
				stripeSessionId: `cs_stats_${randomUUID()}`,
				stripePaymentIntentId: `pi_stats_${randomUUID()}`,
				paidAt: new Date(),
			},
		});

		// Student 1: one APPROVED booking, nothing paid yet.
		const studentStats = await request(app)
			.get("/api/v1/stats/student")
			.set(student1Session.auth);
		expect(studentStats.status).toBe(200);
		expect(studentStats.body.data.totalPaid).toBe(0);
		expect(studentStats.body.data.totalBookings).toBe(1);
		expect(studentStats.body.data.totalApplications).toBe(1);
		expect(studentStats.body.data.pendingApplications).toBe(0);
		expect(studentStats.body.data.activeBooking.status).toBe("APPROVED");
		expect(studentStats.body.data.bookingsByStatus).toMatchObject({
			PENDING: 0,
			APPROVED: 1,
			PAID: 0,
			COMPLETED: 0,
		});

		// Student 2: PAID and totalPaid reflects successful payments.
		const paidStudentStats = await request(app)
			.get("/api/v1/stats/student")
			.set(student2Session.auth);
		expect(paidStudentStats.status).toBe(200);
		expect(paidStudentStats.body.data.totalPaid).toBe(5100);
		expect(paidStudentStats.body.data.activeBooking.status).toBe("PAID");
		expect(paidStudentStats.body.data.recentBookings).toHaveLength(1);

		// Manager stats only include own hostels.
		const managerStats = await request(app)
			.get("/api/v1/stats/manager")
			.set(managerSession.auth);
		expect(managerStats.status).toBe(200);
		expect(managerStats.body.data).toMatchObject({
			totalHostels: 1,
			totalRooms: 1,
			totalSeats: 3,
			availableSeats: 1,
			reservedSeats: 1,
			occupiedSeats: 1,
			maintenanceSeats: 0,
			pendingApplications: 1,
			totalEarnings: 5100,
		});
		expect(managerStats.body.data.myHostels).toHaveLength(1);
		expect(managerStats.body.data.bookingsByStatus).toMatchObject({
			PENDING: 1,
			APPROVED: 1,
			PAID: 1,
			COMPLETED: 0,
		});
		expect(managerStats.body.data.chart).toHaveLength(6);
		expect(
			managerStats.body.data.chart.reduce(
				(sum: number, month: { earnings: number }) => sum + month.earnings,
				0,
			),
		).toBe(5100);
		expect(
			managerStats.body.data.chart.reduce(
				(sum: number, month: { bookings: number }) => sum + month.bookings,
				0,
			),
		).toBe(3);
		expect(managerStats.body.data.recentBookings).toHaveLength(3);

		const otherManagerStats = await request(app)
			.get("/api/v1/stats/manager")
			.set(otherManagerSession.auth);
		expect(otherManagerStats.status).toBe(200);
		expect(otherManagerStats.body.data.totalEarnings).toBe(4050);
		expect(otherManagerStats.body.data.totalHostels).toBe(1);
		expect(otherManagerStats.body.data.totalSeats).toBe(2);
		expect(otherManagerStats.body.data.availableSeats).toBe(2);
		expect(otherManagerStats.body.data.bookingsByStatus.COMPLETED).toBe(1);
		expect(otherManagerStats.body.data.bookingsByStatus.PENDING).toBe(0);

		// Admin sees platform totals and all revenue.
		const adminStats = await request(app)
			.get("/api/v1/stats/admin")
			.set(adminSession.auth);
		expect(adminStats.status).toBe(200);
		expect(adminStats.body.data).toMatchObject({
			totalUsers: 7,
			students: 4,
			managers: 2,
			admins: 1,
			totalHostels: 2,
			pendingHostels: 0,
			totalRooms: 2,
			totalSeats: 5,
			totalBookings: 4,
			totalPayments: 2,
			totalRevenue: 9150,
		});
		expect(adminStats.body.data.bookingsByStatus).toMatchObject({
			PENDING: 1,
			APPROVED: 1,
			PAID: 1,
			COMPLETED: 1,
		});
		expect(adminStats.body.data.recentBookings).toHaveLength(4);
		expect(adminStats.body.data.recentPayments).toHaveLength(2);
		expect(adminStats.body.data.chart).toHaveLength(6);
		expect(
			adminStats.body.data.chart.reduce(
				(sum: number, month: { earnings: number }) => sum + month.earnings,
				0,
			),
		).toBe(9150);

		// Generic /stats/me dispatches by current role.
		const meStats = await request(app)
			.get("/api/v1/stats/me")
			.set(student1Session.auth);
		expect(meStats.status).toBe(200);
		expect(meStats.body.data.totalBookings).toBe(1);

		// Role restrictions.
		expect(
			(await request(app).get("/api/v1/stats/admin").set(student1Session.auth))
				.status,
		).toBe(403);
		expect(
			(await request(app).get("/api/v1/stats/student").set(managerSession.auth))
				.status,
		).toBe(403);
		expect(
			(await request(app).get("/api/v1/stats/manager").set(adminSession.auth))
				.status,
		).toBe(403);
		expect((await request(app).get("/api/v1/stats/student")).status).toBe(401);
	});

	it("allows one review per hostel only after a PAID or COMPLETED booking, with owner edit/delete", async () => {
		const manager = await createUser({
			email: "manager@test.com",
			role: Role.MANAGER,
		});
		const student1 = await createUser({ email: "student1@test.com" });
		const student2 = await createUser({ email: "student2@test.com" });
		await createUser({ email: "student3@test.com" });
		await createUser({ email: "admin@test.com", role: Role.ADMIN });

		const managerSession = await login("manager@test.com");
		const student1Session = await login("student1@test.com");
		const student2Session = await login("student2@test.com");
		const student3Session = await login("student3@test.com");
		const adminSession = await login("admin@test.com");

		const tree = await createHostelTree({
			managerId: manager.id,
			name: "Review Test Hostel",
			capacity: 3,
		});
		const [seatA, seatB] = tree.seats;
		const hostelId = tree.hostel.id;

		// Student 1 has a PAID stay; student 2 has a COMPLETED stay.
		await createApprovedBookingDirect({
			studentId: student1.id,
			seatId: seatA.id,
			hostelId,
			status: BookingStatus.PAID,
			paymentStatus: PaymentStatus.SUCCEEDED,
			seatStatus: SeatStatus.OCCUPIED,
			paymentDeadline: null,
		});
		await createApprovedBookingDirect({
			studentId: student2.id,
			seatId: seatB.id,
			hostelId,
			status: BookingStatus.COMPLETED,
			paymentStatus: PaymentStatus.SUCCEEDED,
			seatStatus: SeatStatus.AVAILABLE,
			paymentDeadline: null,
		});

		const notEligible = await request(app)
			.post("/api/v1/reviews")
			.set(student3Session.auth)
			.send({
				hostelId,
				rating: 5,
				comment: "Never stayed here, just reviewing.",
			});
		expect(notEligible.status).toBe(403);
		expect(notEligible.body.message).toMatch(/after completing payment/i);

		const managerCannotReview = await request(app)
			.post("/api/v1/reviews")
			.set(managerSession.auth)
			.send({
				hostelId,
				rating: 5,
				comment: "Manager should not be able to review.",
			});
		expect(managerCannotReview.status).toBe(403);

		const adminCannotReview = await request(app)
			.post("/api/v1/reviews")
			.set(adminSession.auth)
			.send({
				hostelId,
				rating: 5,
				comment: "Admin should not be able to review.",
			});
		expect(adminCannotReview.status).toBe(403);

		const missingHostel = await request(app)
			.post("/api/v1/reviews")
			.set(student1Session.auth)
			.send({
				hostelId: "00000000-0000-0000-0000-000000000000",
				rating: 5,
				comment: "Valid comment but no hostel.",
			});
		expect(missingHostel.status).toBe(404);

		const invalidRating = await request(app)
			.post("/api/v1/reviews")
			.set(student1Session.auth)
			.send({
				hostelId,
				rating: 6,
				comment: "Rating out of bounds.",
			});
		expect(invalidRating.status).toBe(400);
		expect(invalidRating.body.errors[0].path).toBe("rating");

		const shortComment = await request(app)
			.post("/api/v1/reviews")
			.set(student1Session.auth)
			.send({ hostelId, rating: 4, comment: "ok" });
		expect(shortComment.status).toBe(400);
		expect(shortComment.body.errors[0].path).toBe("comment");

		const createReview = await request(app)
			.post("/api/v1/reviews")
			.set(student1Session.auth)
			.send({
				hostelId,
				rating: 5,
				comment:
					"Spotless room, fast WiFi and a manager who actually replies on time.",
			});
		expect(createReview.status).toBe(201);
		expect(createReview.body.data).toMatchObject({
			hostelId,
			rating: 5,
			studentId: student1.id,
		});
		expect(createReview.body.data.student.email).toBeUndefined();
		expect(createReview.body.data.hostel.name).toBe("Review Test Hostel");
		const review1Id = createReview.body.data.id as string;

		const duplicate = await request(app)
			.post("/api/v1/reviews")
			.set(student1Session.auth)
			.send({
				hostelId,
				rating: 4,
				comment: "Trying to leave a second review for the same hostel.",
			});
		expect(duplicate.status).toBe(409);

		const createSecond = await request(app)
			.post("/api/v1/reviews")
			.set(student2Session.auth)
			.send({
				hostelId,
				rating: 4,
				comment: "Good value overall; the study room gets busy in the evening.",
			});
		expect(createSecond.status).toBe(201);
		const review2Id = createSecond.body.data.id as string;

		const details = await request(app).get(`/api/v1/hostels/${hostelId}`);
		expect(details.status).toBe(200);
		expect(details.body.data.reviewCount).toBe(2);
		expect(details.body.data.averageRating).toBe(4.5);
		expect(details.body.data.reviews).toHaveLength(2);
		expect(details.body.data.reviews[0].student.email).toBeUndefined();

		const updateByOther = await request(app)
			.patch(`/api/v1/reviews/${review1Id}`)
			.set(student2Session.auth)
			.send({ rating: 1 });
		expect(updateByOther.status).toBe(403);

		const updateEmpty = await request(app)
			.patch(`/api/v1/reviews/${review1Id}`)
			.set(student1Session.auth)
			.send({});
		expect(updateEmpty.status).toBe(400);

		const updateExtraField = await request(app)
			.patch(`/api/v1/reviews/${review1Id}`)
			.set(student1Session.auth)
			.send({ rating: 3, hostelId: "elsewhere" });
		expect(updateExtraField.status).toBe(400);

		const update = await request(app)
			.patch(`/api/v1/reviews/${review1Id}`)
			.set(student1Session.auth)
			.send({
				rating: 3,
				comment: "Still good, but the water pressure dropped during my stay.",
			});
		expect(update.status).toBe(200);
		expect(update.body.data.rating).toBe(3);

		const detailsAfterUpdate = await request(app).get(
			`/api/v1/hostels/${hostelId}`,
		);
		expect(detailsAfterUpdate.body.data.averageRating).toBe(3.5);

		const deleteByOther = await request(app)
			.delete(`/api/v1/reviews/${review1Id}`)
			.set(student2Session.auth);
		expect(deleteByOther.status).toBe(403);

		const deleteOwn = await request(app)
			.delete(`/api/v1/reviews/${review1Id}`)
			.set(student1Session.auth);
		expect(deleteOwn.status).toBe(200);
		expect(deleteOwn.body.data).toEqual({ id: review1Id, deleted: true });

		const detailsAfterDelete = await request(app).get(
			`/api/v1/hostels/${hostelId}`,
		);
		expect(detailsAfterDelete.body.data.reviewCount).toBe(1);
		expect(detailsAfterDelete.body.data.averageRating).toBe(4);

		// After deleting, the same student can write a new review.
		const recreate = await request(app)
			.post("/api/v1/reviews")
			.set(student1Session.auth)
			.send({
				hostelId,
				rating: 5,
				comment:
					"Gave it another try and everything was fixed. Excellent stay.",
			});
		expect(recreate.status).toBe(201);

		const deleteMissing = await request(app)
			.delete(`/api/v1/reviews/${review2Id}`)
			.set(student3Session.auth);
		expect(deleteMissing.status).toBe(403);
	});
});
