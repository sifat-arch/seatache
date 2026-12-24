import { randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import request from "supertest";
import { expect } from "vitest";
import app from "../src/app";
import { prisma } from "../src/app/lib/prisma";
import { generateSeatLabels } from "../src/app/utils/seatLabel";
import {
	ApprovalStatus,
	AuthProvider,
	BookingStatus,
	GenderType,
	PaymentStatus,
	Role,
	RoomType,
	SeatStatus,
} from "../src/generated/prisma/enums";

export { prisma };

export const resetDb = async () => {
	await prisma.$transaction([
		prisma.review.deleteMany(),
		prisma.payment.deleteMany(),
		prisma.booking.deleteMany(),
		prisma.seat.deleteMany(),
		prisma.room.deleteMany(),
		prisma.hostel.deleteMany(),
		prisma.user.deleteMany(),
	]);
};

type CreateUserOptions = {
	name?: string;
	email: string;
	password?: string;
	role?: Role;
	university?: string;
	phone?: string;
};

export const createUser = async ({
	name,
	email,
	password = "Password@123",
	role = Role.STUDENT,
	university,
	phone,
}: CreateUserOptions) => {
	const passwordHash = await bcrypt.hash(password, 4);

	return prisma.user.create({
		data: {
			name: name ?? email.split("@")[0],
			email: email.toLowerCase(),
			passwordHash,
			role,
			provider: AuthProvider.LOCAL,
			university: university ?? null,
			phone: phone ?? null,
		},
	});
};

export const login = async (email: string, password = "Password@123") => {
	const response = await request(app)
		.post("/api/v1/auth/login")
		.send({ email, password });

	expect(response.status, JSON.stringify(response.body)).toBe(200);

	return {
		token: response.body.data.token as string,
		user: response.body.data.user as {
			id: string;
			name: string;
			email: string;
			role: Role;
		},
		auth: { Authorization: `Bearer ${response.body.data.token}` },
	};
};

type CreateHostelTreeOptions = {
	managerId: string;
	name?: string;
	city?: string;
	area?: string;
	genderType?: GenderType;
	admissionFee?: number;
	monthlyRent?: number;
	capacity?: number;
	startingPrice?: number;
	approvalStatus?: ApprovalStatus;
	isActive?: boolean;
	isFeatured?: boolean;
	amenities?: string[];
	roomNumber?: string;
	slug?: string;
};

export const createHostelTree = async ({
	managerId,
	name = "Test Hostel",
	city = "Dhaka",
	area = "Mirpur",
	genderType = GenderType.COED,
	admissionFee = 100,
	monthlyRent = 5000,
	capacity = 2,
	startingPrice,
	approvalStatus = ApprovalStatus.APPROVED,
	isActive = true,
	isFeatured = false,
	amenities = ["WiFi"],
	roomNumber = "101",
	slug,
}: CreateHostelTreeOptions) => {
	const hostel = await prisma.hostel.create({
		data: {
			managerId,
			name,
			slug: slug ?? `test-hostel-${randomUUID().slice(0, 10)}`,
			description:
				"A well-maintained test hostel with clean rooms and reliable utilities.",
			address: "House 1, Road 1, Test Avenue",
			city,
			area,
			genderType,
			admissionFee,
			startingPrice: startingPrice ?? monthlyRent,
			images: ["https://example.com/hostel.jpg"],
			amenities,
			rules: ["Quiet hours after 11 PM"],
			approvalStatus,
			isActive,
			isFeatured,
		},
	});

	const room = await prisma.room.create({
		data: {
			hostelId: hostel.id,
			roomNumber,
			floor: 1,
			type:
				capacity === 1
					? RoomType.SINGLE
					: capacity === 2
						? RoomType.DOUBLE
						: capacity === 3
							? RoomType.TRIPLE
							: RoomType.SHARED,
			capacity,
			monthlyRent,
			attachedBath: true,
			balcony: false,
			description: "Test room",
			seats: {
				create: generateSeatLabels(capacity).map((label) => ({
					label,
					status: SeatStatus.AVAILABLE,
				})),
			},
		},
		include: { seats: { orderBy: { label: "asc" } } },
	});

	return { hostel, room, seats: room.seats };
};

export const createApprovedBookingDirect = async (input: {
	studentId: string;
	seatId: string;
	hostelId: string;
	status?: BookingStatus;
	paymentStatus?: PaymentStatus;
	seatStatus?: SeatStatus;
	paymentDeadline?: Date | null;
}) => {
	const seat = await prisma.seat.findUniqueOrThrow({
		where: { id: input.seatId },
		include: {
			room: { include: { hostel: true } },
		},
	});

	const moveInDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
	const durationMonths = 6;
	const endDate = new Date(moveInDate);
	endDate.setMonth(endDate.getMonth() + durationMonths);

	const booking = await prisma.booking.create({
		data: {
			studentId: input.studentId,
			seatId: input.seatId,
			status: input.status ?? BookingStatus.APPROVED,
			paymentStatus: input.paymentStatus ?? PaymentStatus.PENDING,
			moveInDate,
			durationMonths,
			endDate,
			monthlyRentSnapshot: seat.room.monthlyRent,
			admissionFeeSnapshot: seat.room.hostel.admissionFee,
			totalAmount:
				Number(seat.room.monthlyRent) + Number(seat.room.hostel.admissionFee),
			paymentDeadline:
				input.paymentDeadline === undefined
					? new Date(Date.now() + 24 * 60 * 60 * 1000)
					: input.paymentDeadline,
		},
	});

	if (input.seatStatus) {
		await prisma.seat.update({
			where: { id: input.seatId },
			data: { status: input.seatStatus },
		});
	}

	return booking;
};

export const createBookingViaApi = async (
	auth: { Authorization: string },
	seatId: string,
	overrides?: Partial<{
		moveInDate: string;
		durationMonths: number;
		note: string;
	}>,
) => {
	const date = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
	const moveInDate = overrides?.moveInDate ?? date.toISOString().slice(0, 10);

	return request(app)
		.post("/api/v1/bookings")
		.set(auth)
		.send({
			seatId,
			moveInDate,
			durationMonths: overrides?.durationMonths ?? 6,
			note: overrides?.note ?? "Test application note",
		});
};
