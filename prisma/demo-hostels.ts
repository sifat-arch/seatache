import bcrypt from "bcryptjs";
import {
	ApprovalStatus,
	AuthProvider,
	GenderType,
	Role,
	RoomType,
	SeatStatus,
} from "../src/generated/prisma/enums";
import { prisma } from "../src/app/lib/prisma";
import { generateSeatLabels } from "../src/app/utils/seatLabel";

const demoHostels = [
	{
		name: "The Study House Dhanmondi",
		slug: "demo-study-house-dhanmondi",
		city: "Dhaka",
		area: "Dhanmondi",
		genderType: GenderType.COED,
		address: "Road 8A, Dhanmondi, Dhaka",
		description: "A bright, welcoming student stay close to campuses, cafés and the lakeside. Settle into a thoughtfully furnished room with dedicated study space.",
		admissionFee: 3500,
		startingPrice: 7500,
		images: ["https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=1200&q=85"],
		amenities: ["WiFi", "Meals", "Laundry", "Study Room", "CCTV"],
		room: { roomNumber: "D-201", floor: 2, type: RoomType.DOUBLE, capacity: 2, monthlyRent: 7500, attachedBath: true, balcony: true, description: "Sunlit twin room with attached bath and a quiet study nook." },
	},
	{
		name: "Lakeview Residence Uttara",
		slug: "demo-lakeview-residence-uttara",
		city: "Dhaka",
		area: "Uttara",
		genderType: GenderType.FEMALE,
		address: "Sector 7, Uttara, Dhaka",
		description: "A secure and calm residence in Uttara with easy access to transit, grocery shops and nearby universities.",
		admissionFee: 3000,
		startingPrice: 6800,
		images: ["https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=1200&q=85"],
		amenities: ["WiFi", "Meals", "Laundry", "CCTV", "Generator"],
		room: { roomNumber: "U-104", floor: 1, type: RoomType.TRIPLE, capacity: 3, monthlyRent: 6800, attachedBath: true, balcony: false, description: "Comfortable shared room with generous storage and natural light." },
	},
	{
		name: "Campus Corner Chattogram",
		slug: "demo-campus-corner-chattogram",
		city: "Chattogram",
		area: "Panchlaish",
		genderType: GenderType.MALE,
		address: "O.R. Nizam Road, Panchlaish, Chattogram",
		description: "A friendly student community with reliable essentials, roomy common areas and quick access to local campuses.",
		admissionFee: 2500,
		startingPrice: 5900,
		images: ["https://images.unsplash.com/photo-1540518614846-7eded433c457?auto=format&fit=crop&w=1200&q=85"],
		amenities: ["WiFi", "Meals", "Study Room", "Parking", "Security"],
		room: { roomNumber: "C-301", floor: 3, type: RoomType.DOUBLE, capacity: 2, monthlyRent: 5900, attachedBath: false, balcony: true, description: "Airy twin room with balcony and shared lounge nearby." },
	},
	{
		name: "Green Terrace Banani",
		slug: "demo-green-terrace-banani",
		city: "Dhaka",
		area: "Banani",
		genderType: GenderType.FEMALE,
		address: "Road 11, Banani, Dhaka",
		description: "A peaceful, well-kept student residence with a leafy terrace and dedicated study spaces in central Banani.",
		admissionFee: 4000,
		startingPrice: 8200,
		images: ["https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1200&q=85"],
		amenities: ["WiFi", "Meals", "Laundry", "Study Room", "Security"],
		room: { roomNumber: "B-202", floor: 2, type: RoomType.DOUBLE, capacity: 2, monthlyRent: 8200, attachedBath: true, balcony: true, description: "Bright twin room with attached bath and a leafy balcony." },
	},
	{
		name: "North Gate Student Living",
		slug: "demo-north-gate-student-living",
		city: "Dhaka",
		area: "Mohammadpur",
		genderType: GenderType.MALE,
		address: "Town Hall Road, Mohammadpur, Dhaka",
		description: "Comfortable shared living with a friendly community, reliable facilities and convenient local transport.",
		admissionFee: 2200,
		startingPrice: 5200,
		images: ["https://images.unsplash.com/photo-1560185008-b033106af5c3?auto=format&fit=crop&w=1200&q=85"],
		amenities: ["WiFi", "Meals", "Laundry", "CCTV", "Generator"],
		room: { roomNumber: "M-105", floor: 1, type: RoomType.TRIPLE, capacity: 3, monthlyRent: 5200, attachedBath: false, balcony: false, description: "Practical triple room near shared dining and common areas." },
	},
	{
		name: "Shapla House Rajshahi",
		slug: "demo-shapla-house-rajshahi",
		city: "Rajshahi",
		area: "Kazla",
		genderType: GenderType.COED,
		address: "Kazla Gate, Rajshahi",
		description: "A welcoming student home close to campus, with quiet hours, secure entry and comfortable furnished rooms.",
		admissionFee: 1800,
		startingPrice: 4800,
		images: ["https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=1200&q=85"],
		amenities: ["WiFi", "Meals", "Study Room", "Security", "Parking"],
		room: { roomNumber: "R-203", floor: 2, type: RoomType.DOUBLE, capacity: 2, monthlyRent: 4800, attachedBath: true, balcony: false, description: "Neat twin room with attached bath and built-in study desks." },
	},
	{
		name: "Meghna Scholars Residence",
		slug: "demo-meghna-scholars-residence",
		city: "Sylhet",
		area: "Ambarkhana",
		genderType: GenderType.FEMALE,
		address: "Nayasarak, Ambarkhana, Sylhet",
		description: "A secure and relaxed residence designed for students, with meal service and shared spaces for study and rest.",
		admissionFee: 2600,
		startingPrice: 6100,
		images: ["https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1200&q=85"],
		amenities: ["WiFi", "Meals", "Laundry", "CCTV", "Air Conditioning"],
		room: { roomNumber: "S-302", floor: 3, type: RoomType.DOUBLE, capacity: 2, monthlyRent: 6100, attachedBath: true, balcony: true, description: "Comfortable double room with balcony and attached bathroom." },
	},
	{
		name: "Padma Point Living",
		slug: "demo-padma-point-living",
		city: "Khulna",
		area: "Sonadanga",
		genderType: GenderType.MALE,
		address: "Sonadanga Residential Area, Khulna",
		description: "Affordable student accommodation with attentive management, secure entry and easy access to campus routes.",
		admissionFee: 1700,
		startingPrice: 4500,
		images: ["https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=85"],
		amenities: ["WiFi", "Meals", "Laundry", "Generator", "Security"],
		room: { roomNumber: "K-101", floor: 1, type: RoomType.TRIPLE, capacity: 3, monthlyRent: 4500, attachedBath: false, balcony: true, description: "Budget-friendly shared room with an airy balcony." },
	},
	{
		name: "Meghna View Student Suites",
		slug: "demo-meghna-view-student-suites",
		city: "Narayanganj",
		area: "Chashara",
		genderType: GenderType.COED,
		address: "BB Road, Chashara, Narayanganj",
		description: "Modern student suites with flexible room options, clean shared facilities and a convenient central location.",
		admissionFee: 2800,
		startingPrice: 7000,
		images: ["https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=1200&q=85"],
		amenities: ["WiFi", "Meals", "Laundry", "Study Room", "Gym"],
		room: { roomNumber: "N-204", floor: 2, type: RoomType.DOUBLE, capacity: 2, monthlyRent: 7000, attachedBath: true, balcony: true, description: "Modern twin suite with attached bathroom and balcony." },
	},
	{
		name: "Hillview Campus Hostel",
		slug: "demo-hillview-campus-hostel",
		city: "Chattogram",
		area: "Khulshi",
		genderType: GenderType.COED,
		address: "South Khulshi, Chattogram",
		description: "A calm hillside residence for students, offering open views, practical amenities and secure communal living.",
		admissionFee: 3200,
		startingPrice: 7300,
		images: ["https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1200&q=85"],
		amenities: ["WiFi", "Meals", "Study Room", "CCTV", "Parking"],
		room: { roomNumber: "H-401", floor: 4, type: RoomType.DOUBLE, capacity: 2, monthlyRent: 7300, attachedBath: true, balcony: true, description: "Quiet twin room with attached bath and an open hillside view." },
	},
];

async function main() {
	const demoUsers = [
		{ name: "SeatLagbe Demo Student", email: "student@nestseat.com", password: "Student@123", role: Role.STUDENT },
		{ name: "SeatLagbe Demo Manager", email: "manager@nestseat.com", password: "Manager@123", role: Role.MANAGER },
		{ name: "SeatLagbe Demo Admin", email: "admin@nestseat.com", password: "Admin@123", role: Role.ADMIN },
	] as const;
	const accounts: Record<string, { id: string }> = {};
	for (const demoUser of demoUsers) {
		let account = await prisma.user.findUnique({ where: { email: demoUser.email }, select: { id: true } });
		if (!account) {
			account = await prisma.user.create({
			data: {
				name: demoUser.name,
				email: demoUser.email,
				passwordHash: await bcrypt.hash(demoUser.password, 10),
				role: demoUser.role,
				provider: AuthProvider.LOCAL,
			},
			select: { id: true, role: true },
		});
		}
		accounts[demoUser.email] = account;
	}
	const manager = accounts["manager@nestseat.com"];

	let added = 0;
	for (const demo of demoHostels) {
		const exists = await prisma.hostel.findUnique({ where: { slug: demo.slug }, select: { id: true } });
		if (exists) continue;
		const { room, ...hostel } = demo;
		await prisma.hostel.create({
			data: {
				...hostel,
				managerId: manager.id,
				isFeatured: true,
				approvalStatus: ApprovalStatus.APPROVED,
				rooms: {
					create: {
						...room,
						seats: { create: generateSeatLabels(room.capacity).map((label) => ({ label, status: SeatStatus.AVAILABLE })) },
					},
				},
			},
		});
		added += 1;
	}
	await prisma.hostel.updateMany({
		where: { slug: { in: demoHostels.map((hostel) => hostel.slug) } },
		data: { managerId: manager.id },
	});
	console.log(`Demo seed complete. Added ${added} listing(s) and ensured quick-login demo accounts; existing user credentials were left unchanged.`);
	console.log("Student: student@nestseat.com / Student@123");
	console.log("Manager: manager@nestseat.com / Manager@123");
	console.log("Admin: admin@nestseat.com / Admin@123");
}

main()
	.catch((error) => {
		console.error("Demo hostel seed failed:", error);
		process.exitCode = 1;
	})
	.finally(async () => prisma.$disconnect());
