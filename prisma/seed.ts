import bcrypt from "bcryptjs";
import { addDays, addMonths, addHours, subDays, subMonths } from "date-fns";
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
import { Prisma } from "../src/generated/prisma/client";
import { prisma } from "../src/app/lib/prisma";
import { generateSeatLabels } from "../src/app/utils/seatLabel";

type SeedRoom = {
	roomNumber: string;
	floor: number;
	type: RoomType;
	capacity: number;
	monthlyRent: number;
	attachedBath: boolean;
	balcony: boolean;
	description: string;
};

type SeedHostel = {
	name: string;
	slug: string;
	description: string;
	address: string;
	city: string;
	area: string;
	genderType: GenderType;
	admissionFee: number;
	isFeatured: boolean;
	images: string[];
	amenities: string[];
	rules: string[];
	rooms: SeedRoom[];
};

const PASSWORD_SALT_ROUNDS = 10;

const hostelSeeds: SeedHostel[] = [
	{
		name: "Mirpur Student Nest",
		slug: "mirpur-student-nest",
		description:
			"A calm, well-connected student residence in Mirpur with bright study corners, high-speed internet and a friendly community of university students.",
		address: "House 14, Road 7, Mirpur Section 10, Dhaka 1216",
		city: "Dhaka",
		area: "Mirpur",
		genderType: GenderType.COED,
		admissionFee: 100,
		isFeatured: true,
		images: [
			"https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=1200&q=80",
			"https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=1200&q=80",
			"https://images.unsplash.com/photo-1540518614846-7eded433c457?auto=format&fit=crop&w=1200&q=80",
		],
		amenities: ["WiFi", "Meals", "Laundry", "Study Room", "CCTV", "Generator"],
		rules: [
			"Quiet hours after 11:00 PM",
			"No smoking inside the building",
			"Guests must sign in at reception",
		],
		rooms: [
			{
				roomNumber: "101",
				floor: 1,
				type: RoomType.SINGLE,
				capacity: 1,
				monthlyRent: 6500,
				attachedBath: true,
				balcony: false,
				description: "Private single room with a large study desk.",
			},
			{
				roomNumber: "102",
				floor: 1,
				type: RoomType.DOUBLE,
				capacity: 2,
				monthlyRent: 5500,
				attachedBath: true,
				balcony: true,
				description: "Shared double room facing the quiet inner courtyard.",
			},
			{
				roomNumber: "201",
				floor: 2,
				type: RoomType.TRIPLE,
				capacity: 3,
				monthlyRent: 4500,
				attachedBath: false,
				balcony: true,
				description: "Airy triple room with a shared balcony.",
			},
			{
				roomNumber: "202",
				floor: 2,
				type: RoomType.SHARED,
				capacity: 4,
				monthlyRent: 4200,
				attachedBath: false,
				balcony: false,
				description: "Budget-friendly shared room for four students.",
			},
		],
	},
	{
		name: "Uttara Scholars Home",
		slug: "uttara-scholars-home",
		description:
			"Designed for focused learners near Uttara, offering home-cooked meals, a quiet reading room and easy airport and metro access.",
		address: "Plot 22, Sector 7, Uttara, Dhaka 1230",
		city: "Dhaka",
		area: "Uttara",
		genderType: GenderType.MALE,
		admissionFee: 120,
		isFeatured: false,
		images: [
			"https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=1200&q=80",
			"https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1200&q=80",
		],
		amenities: ["WiFi", "Meals", "Laundry", "Parking", "Generator"],
		rules: [
			"Students only",
			"Keep common areas clean",
			"Entry gate closes at midnight",
		],
		rooms: [
			{
				roomNumber: "A1",
				floor: 1,
				type: RoomType.SINGLE,
				capacity: 1,
				monthlyRent: 7000,
				attachedBath: true,
				balcony: true,
				description: "Single room with an attached bath and balcony.",
			},
			{
				roomNumber: "A2",
				floor: 1,
				type: RoomType.DOUBLE,
				capacity: 2,
				monthlyRent: 5800,
				attachedBath: true,
				balcony: false,
				description: "Comfortable double sharing room.",
			},
			{
				roomNumber: "B1",
				floor: 2,
				type: RoomType.TRIPLE,
				capacity: 3,
				monthlyRent: 4800,
				attachedBath: false,
				balcony: true,
				description: "Triple sharing room with cross ventilation.",
			},
		],
	},
	{
		name: "Dhanmondi Lake View Hostel",
		slug: "dhanmondi-lake-view-hostel",
		description:
			"A female-friendly residence a short walk from Dhanmondi Lake and major universities, with 24/7 security and nutritious meals.",
		address: "House 8A, Road 12, Dhanmondi, Dhaka 1209",
		city: "Dhaka",
		area: "Dhanmondi",
		genderType: GenderType.FEMALE,
		admissionFee: 150,
		isFeatured: true,
		images: [
			"https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=1200&q=80",
			"https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=80",
			"https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=80",
		],
		amenities: [
			"WiFi",
			"Meals",
			"Laundry",
			"AC",
			"Security",
			"Study Room",
			"CCTV",
		],
		rules: [
			"Female students only",
			"No male guests above the ground floor",
			"Visitors allowed between 10:00 AM and 6:00 PM",
		],
		rooms: [
			{
				roomNumber: "301",
				floor: 3,
				type: RoomType.SINGLE,
				capacity: 1,
				monthlyRent: 8000,
				attachedBath: true,
				balcony: true,
				description: "Premium single room with air conditioning.",
			},
			{
				roomNumber: "302",
				floor: 3,
				type: RoomType.DOUBLE,
				capacity: 2,
				monthlyRent: 6200,
				attachedBath: true,
				balcony: true,
				description: "Spacious double room with a lake-facing balcony.",
			},
			{
				roomNumber: "303",
				floor: 3,
				type: RoomType.TRIPLE,
				capacity: 3,
				monthlyRent: 5200,
				attachedBath: false,
				balcony: false,
				description: "Triple room ideal for undergraduate students.",
			},
			{
				roomNumber: "304",
				floor: 4,
				type: RoomType.SHARED,
				capacity: 4,
				monthlyRent: 4500,
				attachedBath: false,
				balcony: true,
				description: "Shared room with individual study lamps.",
			},
		],
	},
	{
		name: "Chattogram Hilltop Hostel",
		slug: "chattogram-hilltop-hostel",
		description:
			"Affordable student housing in the heart of Chattogram with hill breezes, a communal kitchen and quick access to the city centre.",
		address: "24 Nasirabad Road, Chattogram 4000",
		city: "Chattogram",
		area: "Nasirabad",
		genderType: GenderType.COED,
		admissionFee: 80,
		isFeatured: false,
		images: [
			"https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=1200&q=80",
			"https://images.unsplash.com/photo-1554995207-c18c203602cb?auto=format&fit=crop&w=1200&q=80",
		],
		amenities: ["WiFi", "Meals", "Laundry", "Communal Kitchen", "Generator"],
		rules: [
			"Keep noise down after 10:30 PM",
			"Clean up after using the kitchen",
			"No candles or open flames",
		],
		rooms: [
			{
				roomNumber: "C1",
				floor: 1,
				type: RoomType.SINGLE,
				capacity: 1,
				monthlyRent: 5000,
				attachedBath: true,
				balcony: false,
				description: "Cozy single room with a work desk.",
			},
			{
				roomNumber: "C2",
				floor: 1,
				type: RoomType.DOUBLE,
				capacity: 2,
				monthlyRent: 4500,
				attachedBath: false,
				balcony: true,
				description: "Double room opening to a shared veranda.",
			},
			{
				roomNumber: "C3",
				floor: 2,
				type: RoomType.TRIPLE,
				capacity: 3,
				monthlyRent: 3800,
				attachedBath: false,
				balcony: false,
				description: "Economical triple sharing room.",
			},
		],
	},
	{
		name: "Khulna Riverside Residence",
		slug: "khulna-riverside-residence",
		description:
			"A quiet, budget-conscious hostel for male students in Khulna with a rooftop study area and daily home-style meals.",
		address: "45 KDA Avenue, Khulna 9100",
		city: "Khulna",
		area: "KDA Avenue",
		genderType: GenderType.MALE,
		admissionFee: 70,
		isFeatured: false,
		images: [
			"https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1200&q=80",
			"https://images.unsplash.com/photo-1493809842364-78817add7ffb?auto=format&fit=crop&w=1200&q=80",
		],
		amenities: ["WiFi", "Meals", "Laundry", "Rooftop Study Area"],
		rules: [
			"No smoking on the premises",
			"Meals are served on fixed schedules",
		],
		rooms: [
			{
				roomNumber: "K1",
				floor: 1,
				type: RoomType.SINGLE,
				capacity: 1,
				monthlyRent: 4200,
				attachedBath: true,
				balcony: false,
				description: "Simple single room with attached bath.",
			},
			{
				roomNumber: "K2",
				floor: 1,
				type: RoomType.DOUBLE,
				capacity: 2,
				monthlyRent: 3900,
				attachedBath: false,
				balcony: true,
				description: "Double room with a quiet street view.",
			},
			{
				roomNumber: "K3",
				floor: 2,
				type: RoomType.TRIPLE,
				capacity: 3,
				monthlyRent: 3500,
				attachedBath: false,
				balcony: false,
				description: "Affordable triple sharing room.",
			},
		],
	},
	{
		name: "Sylhet Tea Garden Hostel",
		slug: "sylhet-tea-garden-hostel",
		description:
			"A bright female residence in Sylhet surrounded by greenery, offering a peaceful study environment and easy transport to nearby universities.",
		address: "12 Amberkhana Main Road, Sylhet 3100",
		city: "Sylhet",
		area: "Amberkhana",
		genderType: GenderType.FEMALE,
		admissionFee: 90,
		isFeatured: false,
		images: [
			"https://images.unsplash.com/photo-1560185007-c5ca9d2c014d?auto=format&fit=crop&w=1200&q=80",
			"https://images.unsplash.com/photo-1560184897-ae75f418493e?auto=format&fit=crop&w=1200&q=80",
		],
		amenities: ["WiFi", "Meals", "Laundry", "Garden", "Security", "CCTV"],
		rules: [
			"Female students only",
			"Main gate locks at 11:00 PM",
			"Keep the garden and common rooms tidy",
		],
		rooms: [
			{
				roomNumber: "S1",
				floor: 1,
				type: RoomType.SINGLE,
				capacity: 1,
				monthlyRent: 5500,
				attachedBath: true,
				balcony: true,
				description: "Garden-facing single room.",
			},
			{
				roomNumber: "S2",
				floor: 1,
				type: RoomType.DOUBLE,
				capacity: 2,
				monthlyRent: 4700,
				attachedBath: true,
				balcony: false,
				description: "Double sharing room with attached bath.",
			},
			{
				roomNumber: "S3",
				floor: 2,
				type: RoomType.TRIPLE,
				capacity: 3,
				monthlyRent: 4000,
				attachedBath: false,
				balcony: true,
				description: "Triple room with a shared balcony.",
			},
			{
				roomNumber: "S4",
				floor: 2,
				type: RoomType.SHARED,
				capacity: 4,
				monthlyRent: 3600,
				attachedBath: false,
				balcony: false,
				description: "Spacious shared room for four students.",
			},
		],
	},
];

const resetDatabase = async () => {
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

const createUsers = async () => {
	const adminPasswordHash = await bcrypt.hash(
		"Admin@123",
		PASSWORD_SALT_ROUNDS,
	);
	const managerPasswordHash = await bcrypt.hash(
		"Manager@123",
		PASSWORD_SALT_ROUNDS,
	);
	const studentPasswordHash = await bcrypt.hash(
		"Student@123",
		PASSWORD_SALT_ROUNDS,
	);

	const admin = await prisma.user.create({
		data: {
			name: "SeatLagbe Admin",
			email: "admin@nestseat.com",
			passwordHash: adminPasswordHash,
			phone: "+8801700000001",
			role: Role.ADMIN,
			provider: AuthProvider.LOCAL,
		},
	});

	const manager = await prisma.user.create({
		data: {
			name: "Rafiqul Islam",
			email: "manager@nestseat.com",
			passwordHash: managerPasswordHash,
			phone: "+8801700000002",
			role: Role.MANAGER,
			provider: AuthProvider.LOCAL,
			avatar:
				"https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=256&q=80",
		},
	});

	const studentSeeds = [
		{
			key: "student1",
			name: "Ayesha Rahman",
			email: "student@nestseat.com",
			phone: "+8801700000011",
			university: "University of Dhaka",
		},
		{
			key: "student2",
			name: "Tanvir Ahmed",
			email: "student2@nestseat.com",
			phone: "+8801700000012",
			university: "Bangladesh University of Engineering and Technology",
		},
		{
			key: "student3",
			name: "Nusrat Jahan",
			email: "student3@nestseat.com",
			phone: "+8801700000013",
			university: "North South University",
		},
		{
			key: "student4",
			name: "Mehedi Hasan",
			email: "student4@nestseat.com",
			phone: "+8801700000014",
			university: "University of Chittagong",
		},
		{
			key: "student5",
			name: "Sadia Islam",
			email: "student5@nestseat.com",
			phone: "+8801700000015",
			university: "Jagannath University",
		},
		{
			key: "student6",
			name: "Farhana Akter",
			email: "student6@nestseat.com",
			phone: "+8801700000016",
			university: "Khulna University",
		},
		{
			key: "student7",
			name: "Rakib Hossain",
			email: "student7@nestseat.com",
			phone: "+8801700000017",
			university: "Shahjalal University of Science and Technology",
		},
	];

	const students: Record<string, { id: string }> = {};

	for (const seed of studentSeeds) {
		const student = await prisma.user.create({
			data: {
				name: seed.name,
				email: seed.email,
				passwordHash: studentPasswordHash,
				phone: seed.phone,
				university: seed.university,
				role: Role.STUDENT,
				provider: AuthProvider.LOCAL,
			},
			select: { id: true },
		});
		students[seed.key] = student;
	}

	return { admin, manager, students };
};

type SeededRoom = {
	id: string;
	roomNumber: string;
	capacity: number;
	monthlyRent: Prisma.Decimal;
	seats: { id: string; label: string }[];
};

type SeededHostel = {
	id: string;
	name: string;
	admissionFee: Prisma.Decimal;
	rooms: SeededRoom[];
};

const createHostels = async (managerId: string) => {
	const hostels: SeededHostel[] = [];

	for (const seed of hostelSeeds) {
		const startingPrice = Math.min(
			...seed.rooms.map((room) => room.monthlyRent),
		);

		const hostel = await prisma.hostel.create({
			data: {
				managerId,
				name: seed.name,
				slug: seed.slug,
				description: seed.description,
				address: seed.address,
				city: seed.city,
				area: seed.area,
				genderType: seed.genderType,
				admissionFee: seed.admissionFee,
				startingPrice,
				images: seed.images,
				amenities: seed.amenities,
				rules: seed.rules,
				isFeatured: seed.isFeatured,
				isActive: true,
				approvalStatus: ApprovalStatus.APPROVED,
			},
		});

		const rooms: SeededRoom[] = [];

		for (const roomSeed of seed.rooms) {
			const room = await prisma.room.create({
				data: {
					hostelId: hostel.id,
					roomNumber: roomSeed.roomNumber,
					floor: roomSeed.floor,
					type: roomSeed.type,
					capacity: roomSeed.capacity,
					monthlyRent: roomSeed.monthlyRent,
					attachedBath: roomSeed.attachedBath,
					balcony: roomSeed.balcony,
					description: roomSeed.description,
					seats: {
						create: generateSeatLabels(roomSeed.capacity).map((label) => ({
							label,
							status: SeatStatus.AVAILABLE,
						})),
					},
				},
				include: { seats: { orderBy: { label: "asc" } } },
			});

			rooms.push({
				id: room.id,
				roomNumber: room.roomNumber,
				capacity: room.capacity,
				monthlyRent: room.monthlyRent,
				seats: room.seats.map((seat) => ({ id: seat.id, label: seat.label })),
			});
		}

		hostels.push({
			id: hostel.id,
			name: hostel.name,
			admissionFee: hostel.admissionFee,
			rooms,
		});
	}

	return hostels;
};

const getRoom = (hostel: SeededHostel, roomNumber: string) => {
	const room = hostel.rooms.find((item) => item.roomNumber === roomNumber);
	if (!room) {
		throw new Error(
			`Seed error: room ${roomNumber} not found in ${hostel.name}.`,
		);
	}
	return room;
};

const getSeat = (hostel: SeededHostel, roomNumber: string, label: string) => {
	const room = getRoom(hostel, roomNumber);
	const seat = room.seats.find((item) => item.label === label);
	if (!seat) {
		throw new Error(
			`Seed error: seat ${label} not found in room ${roomNumber}.`,
		);
	}
	return { ...seat, monthlyRent: room.monthlyRent };
};

const createSeededBooking = async (input: {
	studentId: string;
	hostel: SeededHostel;
	roomNumber: string;
	seatLabel: string;
	status: BookingStatus;
	paymentStatus: PaymentStatus;
	moveInDate: Date;
	durationMonths: number;
	note?: string;
	createdAt: Date;
	paymentDeadline?: Date | null;
	reviewedById?: string | null;
	reviewedAt?: Date | null;
	rejectionReason?: string | null;
	seatStatus: SeatStatus;
	payment?: {
		status: PaymentStatus;
		stripeSessionId: string;
		stripePaymentIntentId?: string;
		paidAt?: Date;
		createdAt?: Date;
	};
}) => {
	const seat = getSeat(input.hostel, input.roomNumber, input.seatLabel);
	const monthlyRentSnapshot = seat.monthlyRent;
	const admissionFeeSnapshot = input.hostel.admissionFee;
	const totalAmount = new Prisma.Decimal(monthlyRentSnapshot).plus(
		admissionFeeSnapshot,
	);

	const booking = await prisma.booking.create({
		data: {
			studentId: input.studentId,
			seatId: seat.id,
			status: input.status,
			paymentStatus: input.paymentStatus,
			moveInDate: input.moveInDate,
			durationMonths: input.durationMonths,
			endDate: addMonths(input.moveInDate, input.durationMonths),
			note: input.note ?? null,
			monthlyRentSnapshot,
			admissionFeeSnapshot,
			totalAmount,
			reviewedById: input.reviewedById ?? null,
			reviewedAt: input.reviewedAt ?? null,
			rejectionReason: input.rejectionReason ?? null,
			paymentDeadline: input.paymentDeadline ?? null,
			createdAt: input.createdAt,
		},
	});

	await prisma.seat.update({
		where: { id: seat.id },
		data: { status: input.seatStatus },
	});

	if (input.payment) {
		await prisma.payment.create({
			data: {
				bookingId: booking.id,
				amount: totalAmount,
				currency: "usd",
				status: input.payment.status,
				stripeSessionId: input.payment.stripeSessionId,
				stripePaymentIntentId: input.payment.stripePaymentIntentId ?? null,
				paidAt: input.payment.paidAt ?? null,
				createdAt: input.payment.createdAt ?? input.createdAt,
			},
		});
	}

	return booking;
};

const main = async () => {
	console.log("Resetting SeatLagbe data...");
	await resetDatabase();

	const now = new Date();
	const { manager, students } = await createUsers();
	const hostels = await createHostels(manager.id);

	// 1. PENDING application - seat remains AVAILABLE until manager approval.
	await createSeededBooking({
		studentId: students.student1.id,
		hostel: hostels[0],
		roomNumber: "101",
		seatLabel: "A",
		status: BookingStatus.PENDING,
		paymentStatus: PaymentStatus.UNPAID,
		moveInDate: addDays(now, 10),
		durationMonths: 6,
		note: "I have classes at 8:00 AM, so a quiet room would be ideal.",
		createdAt: subDays(now, 1),
		seatStatus: SeatStatus.AVAILABLE,
	});

	// 2. APPROVED application - seat RESERVED and payment window open.
	await createSeededBooking({
		studentId: students.student2.id,
		hostel: hostels[0],
		roomNumber: "102",
		seatLabel: "A",
		status: BookingStatus.APPROVED,
		paymentStatus: PaymentStatus.PENDING,
		moveInDate: addDays(now, 12),
		durationMonths: 6,
		note: "Please confirm the earliest move-in time.",
		createdAt: subDays(now, 2),
		paymentDeadline: addHours(now, 20),
		reviewedById: manager.id,
		reviewedAt: subDays(now, 1),
		seatStatus: SeatStatus.RESERVED,
		payment: {
			status: PaymentStatus.PENDING,
			stripeSessionId: "cs_test_seed_approved_001",
			createdAt: subDays(now, 1),
		},
	});

	// 3. PAID application - seat OCCUPIED and Stripe payment SUCCEEDED.
	const paidCreatedAt = subDays(now, 22);
	await createSeededBooking({
		studentId: students.student3.id,
		hostel: hostels[1],
		roomNumber: "A2",
		seatLabel: "A",
		status: BookingStatus.PAID,
		paymentStatus: PaymentStatus.SUCCEEDED,
		moveInDate: addDays(now, 5),
		durationMonths: 6,
		note: "Move-in after 3:00 PM, please.",
		createdAt: paidCreatedAt,
		reviewedById: manager.id,
		reviewedAt: addDays(paidCreatedAt, 1),
		seatStatus: SeatStatus.OCCUPIED,
		payment: {
			status: PaymentStatus.SUCCEEDED,
			stripeSessionId: "cs_test_seed_paid_001",
			stripePaymentIntentId: "pi_test_seed_paid_001",
			paidAt: addDays(paidCreatedAt, 1),
			createdAt: addDays(paidCreatedAt, 1),
		},
	});

	// 4. COMPLETED stay - historical paid booking, seat AVAILABLE again.
	const completedCreatedAt = subMonths(now, 3);
	await createSeededBooking({
		studentId: students.student4.id,
		hostel: hostels[2],
		roomNumber: "302",
		seatLabel: "A",
		status: BookingStatus.COMPLETED,
		paymentStatus: PaymentStatus.SUCCEEDED,
		moveInDate: subMonths(now, 3),
		durationMonths: 3,
		note: "Great location near my campus.",
		createdAt: completedCreatedAt,
		reviewedById: manager.id,
		reviewedAt: subMonths(now, 2),
		seatStatus: SeatStatus.AVAILABLE,
		payment: {
			status: PaymentStatus.SUCCEEDED,
			stripeSessionId: "cs_test_seed_completed_001",
			stripePaymentIntentId: "pi_test_seed_completed_001",
			paidAt: addDays(completedCreatedAt, 2),
			createdAt: addDays(completedCreatedAt, 2),
		},
	});

	// 5. REJECTED application.
	await createSeededBooking({
		studentId: students.student5.id,
		hostel: hostels[3],
		roomNumber: "C2",
		seatLabel: "A",
		status: BookingStatus.REJECTED,
		paymentStatus: PaymentStatus.UNPAID,
		moveInDate: addDays(now, 14),
		durationMonths: 4,
		note: "Applying for the upcoming semester.",
		createdAt: subDays(now, 5),
		reviewedById: manager.id,
		reviewedAt: subDays(now, 4),
		rejectionReason:
			"Seat already promised to another applicant for this semester.",
		seatStatus: SeatStatus.AVAILABLE,
	});

	// 6. CANCELLED application (was approved, then cancelled before payment).
	const cancelledCreatedAt = subDays(now, 9);
	await createSeededBooking({
		studentId: students.student6.id,
		hostel: hostels[4],
		roomNumber: "K2",
		seatLabel: "A",
		status: BookingStatus.CANCELLED,
		paymentStatus: PaymentStatus.FAILED,
		moveInDate: addDays(now, 15),
		durationMonths: 3,
		note: "Changed my plans and cancelled before paying.",
		createdAt: cancelledCreatedAt,
		reviewedById: manager.id,
		reviewedAt: subDays(now, 8),
		seatStatus: SeatStatus.AVAILABLE,
		payment: {
			status: PaymentStatus.FAILED,
			stripeSessionId: "cs_test_seed_cancelled_001",
			createdAt: subDays(now, 8),
		},
	});

	// 7. EXPIRED application (24-hour payment window elapsed).
	const expiredCreatedAt = subDays(now, 6);
	await createSeededBooking({
		studentId: students.student7.id,
		hostel: hostels[5],
		roomNumber: "S3",
		seatLabel: "A",
		status: BookingStatus.EXPIRED,
		paymentStatus: PaymentStatus.FAILED,
		moveInDate: addDays(now, 13),
		durationMonths: 6,
		note: "Could not complete payment within the deadline.",
		createdAt: expiredCreatedAt,
		paymentDeadline: subDays(now, 4),
		reviewedById: manager.id,
		reviewedAt: subDays(now, 5),
		seatStatus: SeatStatus.AVAILABLE,
		payment: {
			status: PaymentStatus.FAILED,
			stripeSessionId: "cs_test_seed_expired_001",
			createdAt: subDays(now, 5),
		},
	});

	// A few seats in MAINTENANCE so every seat state is visible in the UI.
	const maintenanceSeats = [
		{ hostel: hostels[0], room: "201", label: "B" },
		{ hostel: hostels[1], room: "B1", label: "B" },
		{ hostel: hostels[2], room: "304", label: "B" },
		{ hostel: hostels[3], room: "C3", label: "C" },
		{ hostel: hostels[4], room: "K3", label: "C" },
		{ hostel: hostels[5], room: "S4", label: "D" },
	];

	for (const item of maintenanceSeats) {
		const seat = getSeat(item.hostel, item.room, item.label);
		await prisma.seat.update({
			where: { id: seat.id },
			data: { status: SeatStatus.MAINTENANCE },
		});
	}

	// Reviews from students who actually have a PAID or COMPLETED stay.
	await prisma.review.createMany({
		data: [
			{
				studentId: students.student3.id,
				hostelId: hostels[1].id,
				rating: 5,
				comment:
					"Clean rooms, dependable WiFi and the meals taste like home. The manager responded quickly to every question.",
				createdAt: subDays(now, 2),
			},
			{
				studentId: students.student4.id,
				hostelId: hostels[2].id,
				rating: 4,
				comment:
					"Very safe and well located. The study room gets busy in the evening, but everything else was excellent.",
				createdAt: subMonths(now, 1),
			},
		],
	});

	console.log("Seed completed successfully.");
	console.log("");
	console.log("Demo accounts:");
	console.log("  Admin   : admin@nestseat.com    / Admin@123");
	console.log("  Manager : manager@nestseat.com  / Manager@123");
	console.log("  Student : student@nestseat.com  / Student@123");
	console.log(
		"  More students: student2@nestseat.com ... student7@nestseat.com / Student@123",
	);
};

main()
	.catch((error) => {
		console.error("Seeding failed:", error);
		process.exitCode = 1;
	})
	.finally(async () => {
		await prisma.$disconnect();
	});
