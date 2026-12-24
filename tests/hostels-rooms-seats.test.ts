import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import app from "../src/app";
import {
	ApprovalStatus,
	BookingStatus,
	GenderType,
	PaymentStatus,
	Role,
	SeatStatus,
} from "../src/generated/prisma/enums";
import {
	createApprovedBookingDirect,
	createBookingViaApi,
	createHostelTree,
	createUser,
	login,
	prisma,
	resetDb,
} from "./helpers";

const validHostelPayload = {
	name: "Green Valley Student Hostel",
	description:
		"A quiet and spacious hostel with study rooms, home-style meals and reliable internet for university students.",
	address: "House 12, Road 4, Mirpur, Dhaka",
	city: "Dhaka",
	area: "Mirpur",
	genderType: GenderType.COED,
	admissionFee: 150,
	images: ["https://example.com/hostel-front.jpg"],
	amenities: ["WiFi", "Meals", "Laundry"],
	rules: ["Quiet hours after 11 PM"],
};

describe("Hostels, rooms and seats", () => {
	beforeEach(async () => {
		await resetDb();
	});

	it("creates a PENDING manager hostel, hides it publicly, then lets an admin approve and feature it", async () => {
		const manager = await createUser({
			email: "manager@example.com",
			role: Role.MANAGER,
		});
		await createUser({ email: "admin@example.com", role: Role.ADMIN });
		await createUser({ email: "student@example.com", role: Role.STUDENT });

		const managerSession = await login("manager@example.com");
		const adminSession = await login("admin@example.com");
		const studentSession = await login("student@example.com");

		const forbiddenCreate = await request(app)
			.post("/api/v1/hostels")
			.set(studentSession.auth)
			.send(validHostelPayload);
		expect(forbiddenCreate.status).toBe(403);

		const invalidCreate = await request(app)
			.post("/api/v1/hostels")
			.set(managerSession.auth)
			.send({ name: "X" });
		expect(invalidCreate.status).toBe(400);
		expect(Array.isArray(invalidCreate.body.errors)).toBe(true);

		const createResponse = await request(app)
			.post("/api/v1/hostels")
			.set(managerSession.auth)
			.send(validHostelPayload);

		expect(createResponse.status).toBe(201);
		expect(createResponse.body.data).toMatchObject({
			name: validHostelPayload.name,
			approvalStatus: ApprovalStatus.PENDING,
			managerId: manager.id,
			isActive: true,
			isFeatured: false,
		});
		expect(createResponse.body.data.slug).toBeTruthy();

		const hostelId = createResponse.body.data.id;

		const publicList = await request(app).get("/api/v1/hostels?search=Green");
		expect(publicList.status).toBe(200);
		expect(publicList.body.data).toHaveLength(0);
		expect(publicList.body.meta.total).toBe(0);

		const publicDetails = await request(app).get(`/api/v1/hostels/${hostelId}`);
		expect(publicDetails.status).toBe(404);

		const managerAdminList = await request(app)
			.get("/api/v1/admin/hostels")
			.set(managerSession.auth);
		expect(managerAdminList.status).toBe(403);

		const pendingAdminList = await request(app)
			.get("/api/v1/admin/hostels?approvalStatus=PENDING&search=Green")
			.set(adminSession.auth);
		expect(pendingAdminList.status).toBe(200);
		expect(pendingAdminList.body.meta.total).toBe(1);
		expect(pendingAdminList.body.data[0].id).toBe(hostelId);

		const approve = await request(app)
			.patch(`/api/v1/admin/hostels/${hostelId}/approve`)
			.set(adminSession.auth)
			.send({ approvalStatus: ApprovalStatus.APPROVED, isFeatured: true });
		expect(approve.status).toBe(200);
		expect(approve.body.data).toMatchObject({
			approvalStatus: ApprovalStatus.APPROVED,
			isFeatured: true,
		});

		const approvedList = await request(app).get("/api/v1/hostels?search=Green");
		expect(approvedList.status).toBe(200);
		expect(approvedList.body.data).toHaveLength(1);
		expect(approvedList.body.data[0]).toMatchObject({
			approvalStatus: ApprovalStatus.APPROVED,
			isFeatured: true,
			roomCount: 0,
			reviewCount: 0,
			averageRating: 0,
		});

		const featured = await request(app).get("/api/v1/hostels/featured");
		expect(featured.status).toBe(200);
		expect(featured.body.data).toHaveLength(1);
		expect(featured.body.data[0].id).toBe(hostelId);

		const details = await request(app).get(`/api/v1/hostels/${hostelId}`);
		expect(details.status).toBe(200);
		expect(details.body.data.rooms).toEqual([]);
		expect(details.body.data.manager.email).toBeUndefined();
		expect(details.body.data.manager.id).toBe(manager.id);

		// Admin-created hostels are APPROVED immediately.
		const adminCreate = await request(app)
			.post("/api/v1/hostels")
			.set(adminSession.auth)
			.send({
				...validHostelPayload,
				name: "Admin Approved Hostel",
			});
		expect(adminCreate.status).toBe(201);
		expect(adminCreate.body.data.approvalStatus).toBe(ApprovalStatus.APPROVED);
	});

	it("searches, filters, sorts and paginates only APPROVED active hostels", async () => {
		const manager = await createUser({
			email: "manager@example.com",
			role: Role.MANAGER,
		});
		const others = await createUser({
			email: "other@example.com",
			role: Role.MANAGER,
		});

		const alpha = await createHostelTree({
			managerId: manager.id,
			name: "Alpha Nest",
			city: "Dhaka",
			area: "Mirpur",
			genderType: GenderType.MALE,
			monthlyRent: 4000,
			amenities: ["WiFi", "Gym"],
			isFeatured: true,
		});
		const beta = await createHostelTree({
			managerId: manager.id,
			name: "Beta Stay",
			city: "Dhaka",
			area: "Dhanmondi",
			genderType: GenderType.FEMALE,
			monthlyRent: 7000,
			amenities: ["WiFi"],
		});
		const gamma = await createHostelTree({
			managerId: manager.id,
			name: "Gamma Home",
			city: "Chattogram",
			area: "Nasirabad",
			genderType: GenderType.COED,
			monthlyRent: 5500,
			amenities: ["WiFi", "Gym", "Meals"],
		});
		const delta = await createHostelTree({
			managerId: manager.id,
			name: "Delta Lodge",
			city: "Sylhet",
			area: "Amberkhana",
			genderType: GenderType.MALE,
			monthlyRent: 3000,
			amenities: ["Meals"],
		});

		// Neither may appear in public results.
		await createHostelTree({
			managerId: manager.id,
			name: "Pending Palace",
			approvalStatus: ApprovalStatus.PENDING,
			monthlyRent: 1000,
		});
		await createHostelTree({
			managerId: others.id,
			name: "Inactive Inn",
			approvalStatus: ApprovalStatus.APPROVED,
			isActive: false,
			monthlyRent: 900,
		});

		const all = await request(app).get("/api/v1/hostels");
		expect(all.status).toBe(200);
		expect(all.body.meta).toMatchObject({
			page: 1,
			limit: 12,
			total: 4,
			totalPages: 1,
		});

		const ascending = await request(app).get("/api/v1/hostels?sort=price_asc");
		expect(
			ascending.body.data.map((item: { name: string }) => item.name),
		).toEqual(["Delta Lodge", "Alpha Nest", "Gamma Home", "Beta Stay"]);

		const descending = await request(app).get(
			"/api/v1/hostels?sort=price_desc",
		);
		expect(
			descending.body.data.map((item: { name: string }) => item.name),
		).toEqual(["Beta Stay", "Gamma Home", "Alpha Nest", "Delta Lodge"]);

		const byName = await request(app).get("/api/v1/hostels?sort=name");
		expect(byName.body.data.map((item: { name: string }) => item.name)).toEqual(
			["Alpha Nest", "Beta Stay", "Delta Lodge", "Gamma Home"],
		);

		const search = await request(app).get("/api/v1/hostels?search=mirpur");
		expect(search.body.data).toHaveLength(1);
		expect(search.body.data[0].name).toBe("Alpha Nest");

		const city = await request(app).get("/api/v1/hostels?city=dhaka");
		expect(city.body.data.map((item: { name: string }) => item.name)).toEqual(
			expect.arrayContaining(["Alpha Nest", "Beta Stay"]),
		);
		expect(city.body.data).toHaveLength(2);

		const gender = await request(app).get("/api/v1/hostels?genderType=FEMALE");
		expect(gender.body.data).toHaveLength(1);
		expect(gender.body.data[0].name).toBe("Beta Stay");

		const price = await request(app).get(
			"/api/v1/hostels?minPrice=4500&maxPrice=6000",
		);
		expect(price.body.data).toHaveLength(1);
		expect(price.body.data[0].name).toBe("Gamma Home");

		const amenitiesComma = await request(app).get(
			"/api/v1/hostels?amenities=WiFi,Gym",
		);
		expect(
			amenitiesComma.body.data.map((item: { name: string }) => item.name),
		).toEqual(expect.arrayContaining(["Alpha Nest", "Gamma Home"]));
		expect(amenitiesComma.body.data).toHaveLength(2);

		const amenitiesRepeated = await request(app).get(
			"/api/v1/hostels?amenities=WiFi&amenities=Meals",
		);
		expect(amenitiesRepeated.body.data).toHaveLength(1);
		expect(amenitiesRepeated.body.data[0].name).toBe("Gamma Home");

		const featured = await request(app).get("/api/v1/hostels/featured");
		expect(featured.body.data).toHaveLength(1);
		expect(featured.body.data[0].name).toBe("Alpha Nest");

		const pageTwo = await request(app).get(
			"/api/v1/hostels?sort=price_asc&page=2&limit=2",
		);
		expect(
			pageTwo.body.data.map((item: { name: string }) => item.name),
		).toEqual(["Gamma Home", "Beta Stay"]);
		expect(pageTwo.body.meta).toMatchObject({
			page: 2,
			limit: 2,
			total: 4,
			totalPages: 2,
		});

		// Details expose rooms, seats and live seat status.
		const details = await request(app).get(
			`/api/v1/hostels/${alpha.hostel.id}`,
		);
		expect(details.status).toBe(200);
		expect(details.body.data.rooms).toHaveLength(1);
		expect(details.body.data.rooms[0].seats).toHaveLength(2);
		expect(details.body.data.rooms[0].seats[0].label).toBe("A");

		for (const badQuery of [
			"sort=cheapest",
			"minPrice=5000&maxPrice=1000",
			"genderType=ROBOT",
		]) {
			const bad = await request(app).get(`/api/v1/hostels?${badQuery}`);
			expect(bad.status).toBe(400);
			expect(bad.body.success).toBe(false);
		}

		// Silence unused variable warnings while keeping ids for debugging.
		expect([alpha, beta, gamma, delta].every((item) => item.hostel.id)).toBe(
			true,
		);
	});

	it("enforces ownership, auto-generates seats, keeps capacity immutable and syncs startingPrice", async () => {
		const manager = await createUser({
			email: "manager@example.com",
			role: Role.MANAGER,
		});
		await createUser({ email: "other@example.com", role: Role.MANAGER });

		const managerSession = await login("manager@example.com");
		const otherSession = await login("other@example.com");

		const tree = await createHostelTree({
			managerId: manager.id,
			monthlyRent: 6000,
			capacity: 2,
			roomNumber: "101",
		});
		const hostelId = tree.hostel.id;

		const otherEdit = await request(app)
			.patch(`/api/v1/hostels/${hostelId}`)
			.set(otherSession.auth)
			.send({ name: "Stolen Hostel" });
		expect(otherEdit.status).toBe(403);

		const otherRoom = await request(app)
			.post(`/api/v1/hostels/${hostelId}/rooms`)
			.set(otherSession.auth)
			.send({
				roomNumber: "999",
				floor: 1,
				type: "SINGLE",
				capacity: 1,
				monthlyRent: 1000,
			});
		expect(otherRoom.status).toBe(403);

		const editWithoutAuth = await request(app)
			.patch(`/api/v1/hostels/${hostelId}`)
			.send({ name: "No Auth" });
		expect(editWithoutAuth.status).toBe(401);

		const forbiddenStatusField = await request(app)
			.patch(`/api/v1/hostels/${hostelId}`)
			.set(managerSession.auth)
			.send({ approvalStatus: ApprovalStatus.APPROVED, isFeatured: true });
		expect(forbiddenStatusField.status).toBe(400);

		const renamed = await request(app)
			.patch(`/api/v1/hostels/${hostelId}`)
			.set(managerSession.auth)
			.send({ name: "Renamed Test Hostel" });
		expect(renamed.status).toBe(200);
		expect(renamed.body.data.name).toBe("Renamed Test Hostel");

		const createRoom = await request(app)
			.post(`/api/v1/hostels/${hostelId}/rooms`)
			.set(managerSession.auth)
			.send({
				roomNumber: "202",
				floor: 2,
				type: "TRIPLE",
				capacity: 3,
				monthlyRent: 4500,
				attachedBath: true,
				balcony: false,
				description: "Triple room with a study desk",
			});

		expect(createRoom.status).toBe(201);
		expect(
			createRoom.body.data.seats.map((s: { label: string }) => s.label),
		).toEqual(["A", "B", "C"]);
		expect(createRoom.body.data.capacity).toBe(3);

		const roomId = createRoom.body.data.id;

		const duplicateRoom = await request(app)
			.post(`/api/v1/hostels/${hostelId}/rooms`)
			.set(managerSession.auth)
			.send({
				roomNumber: "202",
				floor: 2,
				type: "DOUBLE",
				capacity: 2,
				monthlyRent: 4000,
			});
		expect(duplicateRoom.status).toBe(409);

		let details = await request(app).get(`/api/v1/hostels/${hostelId}`);
		expect(Number(details.body.data.startingPrice)).toBe(4500);

		const updateRent = await request(app)
			.patch(`/api/v1/rooms/${roomId}`)
			.set(managerSession.auth)
			.send({ monthlyRent: 3500 });
		expect(updateRent.status).toBe(200);
		expect(Number(updateRent.body.data.monthlyRent)).toBe(3500);

		const myHostels = await request(app)
			.get("/api/v1/hostels/my")
			.set(managerSession.auth);
		expect(myHostels.status).toBe(200);
		expect(myHostels.body.data).toHaveLength(1);
		expect(Number(myHostels.body.data[0].startingPrice)).toBe(3500);
		expect(myHostels.body.data[0].rooms).toHaveLength(2);
		expect(myHostels.body.data[0].roomCount).toBe(2);
		expect(myHostels.body.data[0].totalSeats).toBe(5);
		expect(myHostels.body.data[0].availableSeats).toBe(5);

		const changeCapacity = await request(app)
			.patch(`/api/v1/rooms/${roomId}`)
			.set(managerSession.auth)
			.send({ capacity: 4 });
		expect(changeCapacity.status).toBe(400);
		expect(changeCapacity.body.errors[0].path).toBe("capacity");

		const duplicateRename = await request(app)
			.patch(`/api/v1/rooms/${roomId}`)
			.set(managerSession.auth)
			.send({ roomNumber: "101" });
		expect(duplicateRename.status).toBe(409);

		const updateRoom = await request(app)
			.patch(`/api/v1/rooms/${roomId}`)
			.set(managerSession.auth)
			.send({ type: "DOUBLE", attachedBath: false, balcony: true });
		expect(updateRoom.status).toBe(200);
		expect(updateRoom.body.data.type).toBe("DOUBLE");
		expect(updateRoom.body.data.balcony).toBe(true);

		const otherUpdateRoom = await request(app)
			.patch(`/api/v1/rooms/${roomId}`)
			.set(otherSession.auth)
			.send({ monthlyRent: 100 });
		expect(otherUpdateRoom.status).toBe(403);

		const deleteRoom = await request(app)
			.delete(`/api/v1/rooms/${tree.room.id}`)
			.set(managerSession.auth);
		expect(deleteRoom.status).toBe(200);
		expect(deleteRoom.body.data).toEqual({ deleted: true, archived: false });

		details = await request(app).get(`/api/v1/hostels/${hostelId}`);
		expect(details.body.data.rooms).toHaveLength(1);
		expect(Number(details.body.data.startingPrice)).toBe(3500);
	});

	it("returns 409 when deleting a hostel or room with active bookings and preserves history by archiving", async () => {
		const manager = await createUser({
			email: "manager@example.com",
			role: Role.MANAGER,
		});
		const student = await createUser({
			email: "student@example.com",
			role: Role.STUDENT,
		});

		const managerSession = await login("manager@example.com");
		const studentSession = await login("student@example.com");

		const tree = await createHostelTree({
			managerId: manager.id,
			capacity: 2,
		});

		const booking = await createApprovedBookingDirect({
			studentId: student.id,
			seatId: tree.seats[0].id,
			hostelId: tree.hostel.id,
			status: BookingStatus.APPROVED,
			paymentStatus: PaymentStatus.PENDING,
			seatStatus: SeatStatus.RESERVED,
		});

		const roomDeleteBlocked = await request(app)
			.delete(`/api/v1/rooms/${tree.room.id}`)
			.set(managerSession.auth);
		expect(roomDeleteBlocked.status).toBe(409);
		expect(roomDeleteBlocked.body.message).toMatch(/active bookings/i);

		const hostelDeleteBlocked = await request(app)
			.delete(`/api/v1/hostels/${tree.hostel.id}`)
			.set(managerSession.auth);
		expect(hostelDeleteBlocked.status).toBe(409);

		// Cancel the approved booking. The seat is freed.
		const cancel = await request(app)
			.patch(`/api/v1/bookings/${booking.id}/cancel`)
			.set(studentSession.auth);
		expect(cancel.status).toBe(200);
		expect(cancel.body.data.status).toBe(BookingStatus.CANCELLED);

		const freedSeat = await prisma.seat.findUniqueOrThrow({
			where: { id: tree.seats[0].id },
		});
		expect(freedSeat.status).toBe(SeatStatus.AVAILABLE);

		// Now there is no active booking, but booking history exists, so the
		// room is archived rather than hard-deleted.
		const roomDelete = await request(app)
			.delete(`/api/v1/rooms/${tree.room.id}`)
			.set(managerSession.auth);
		expect(roomDelete.status).toBe(200);
		expect(roomDelete.body.data).toEqual({ deleted: true, archived: true });

		const archivedRoom = await prisma.room.findUniqueOrThrow({
			where: { id: tree.room.id },
		});
		expect(archivedRoom.isActive).toBe(false);

		// A room with no booking history is hard-deleted.
		const emptyTree = await createHostelTree({
			managerId: manager.id,
			name: "Empty Hostel",
			capacity: 1,
		});
		const hardDeleteRoom = await request(app)
			.delete(`/api/v1/rooms/${emptyTree.room.id}`)
			.set(managerSession.auth);
		expect(hardDeleteRoom.status).toBe(200);
		expect(hardDeleteRoom.body.data).toEqual({
			deleted: true,
			archived: false,
		});
		expect(
			await prisma.room.findUnique({ where: { id: emptyTree.room.id } }),
		).toBeNull();

		// Hostel with only historical booking is archived.
		const hostelArchive = await request(app)
			.delete(`/api/v1/hostels/${tree.hostel.id}`)
			.set(managerSession.auth);
		expect(hostelArchive.status).toBe(200);
		expect(hostelArchive.body.data).toEqual({ deleted: true, archived: true });

		const archivedHostel = await prisma.hostel.findUniqueOrThrow({
			where: { id: tree.hostel.id },
		});
		expect(archivedHostel.isActive).toBe(false);
		expect(archivedHostel.isFeatured).toBe(false);

		const publicDetails = await request(app).get(
			`/api/v1/hostels/${tree.hostel.id}`,
		);
		expect(publicDetails.status).toBe(404);

		// Hostel without any rooms/bookings is hard-deleted.
		const emptyHostel = await createHostelTree({
			managerId: manager.id,
			name: "Another Empty Hostel",
			capacity: 1,
		});
		await prisma.room.delete({ where: { id: emptyHostel.room.id } });
		const hardDeleteHostel = await request(app)
			.delete(`/api/v1/hostels/${emptyHostel.hostel.id}`)
			.set(managerSession.auth);
		expect(hardDeleteHostel.status).toBe(200);
		expect(hardDeleteHostel.body.data).toEqual({
			deleted: true,
			archived: false,
		});
	});

	it("lets only the owning manager or admin manage seats and blocks changes on active seats", async () => {
		const manager = await createUser({
			email: "manager@example.com",
			role: Role.MANAGER,
		});
		await createUser({ email: "other@example.com", role: Role.MANAGER });
		await createUser({ email: "admin@example.com", role: Role.ADMIN });
		await createUser({ email: "student@example.com", role: Role.STUDENT });

		const managerSession = await login("manager@example.com");
		const otherSession = await login("other@example.com");
		const adminSession = await login("admin@example.com");
		const studentSession = await login("student@example.com");

		const tree = await createHostelTree({
			managerId: manager.id,
			capacity: 3,
		});
		const [seatA, seatB] = tree.seats;

		const setMaintenance = await request(app)
			.patch(`/api/v1/seats/${seatA.id}`)
			.set(managerSession.auth)
			.send({ status: SeatStatus.MAINTENANCE });
		expect(setMaintenance.status).toBe(200);
		expect(setMaintenance.body.data.status).toBe(SeatStatus.MAINTENANCE);

		const restoreAvailable = await request(app)
			.patch(`/api/v1/seats/${seatA.id}`)
			.set(managerSession.auth)
			.send({ status: SeatStatus.AVAILABLE });
		expect(restoreAvailable.status).toBe(200);
		expect(restoreAvailable.body.data.status).toBe(SeatStatus.AVAILABLE);

		const invalidStatus = await request(app)
			.patch(`/api/v1/seats/${seatA.id}`)
			.set(managerSession.auth)
			.send({ status: SeatStatus.OCCUPIED });
		expect(invalidStatus.status).toBe(400);

		const otherManager = await request(app)
			.patch(`/api/v1/seats/${seatA.id}`)
			.set(otherSession.auth)
			.send({ status: SeatStatus.MAINTENANCE });
		expect(otherManager.status).toBe(403);

		const studentAttempt = await request(app)
			.patch(`/api/v1/seats/${seatA.id}`)
			.set(studentSession.auth)
			.send({ label: "HACK" });
		expect(studentAttempt.status).toBe(403);

		const rename = await request(app)
			.patch(`/api/v1/seats/${seatB.id}`)
			.set(managerSession.auth)
			.send({ label: "B1" });
		expect(rename.status).toBe(200);
		expect(rename.body.data.label).toBe("B1");

		const duplicateLabel = await request(app)
			.patch(`/api/v1/seats/${seatB.id}`)
			.set(managerSession.auth)
			.send({ label: "A" });
		expect(duplicateLabel.status).toBe(409);

		const adminRename = await request(app)
			.patch(`/api/v1/seats/${seatB.id}`)
			.set(adminSession.auth)
			.send({ label: "B2" });
		expect(adminRename.status).toBe(200);
		expect(adminRename.body.data.label).toBe("B2");

		// A pending application also blocks changing the seat to maintenance.
		const apply = await createBookingViaApi(studentSession.auth, seatA.id);
		expect(apply.status).toBe(201);

		const blockedByPending = await request(app)
			.patch(`/api/v1/seats/${seatA.id}`)
			.set(managerSession.auth)
			.send({ status: SeatStatus.MAINTENANCE });
		expect(blockedByPending.status).toBe(409);

		// After cancellation the seat can be put into maintenance again.
		const cancel = await request(app)
			.patch(`/api/v1/bookings/${apply.body.data.id}/cancel`)
			.set(studentSession.auth);
		expect(cancel.status).toBe(200);

		const maintenanceAfterCancel = await request(app)
			.patch(`/api/v1/seats/${seatA.id}`)
			.set(managerSession.auth)
			.send({ status: SeatStatus.MAINTENANCE });
		expect(maintenanceAfterCancel.status).toBe(200);
	});
});
