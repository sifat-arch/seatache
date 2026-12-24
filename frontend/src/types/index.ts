export type Role = "STUDENT" | "MANAGER" | "ADMIN";
export type AuthProvider = "LOCAL" | "GOOGLE";
export type GenderType = "MALE" | "FEMALE" | "COED";
export type ApprovalStatus = "PENDING" | "APPROVED" | "REJECTED";
export type RoomType = "SINGLE" | "DOUBLE" | "TRIPLE" | "SHARED";
export type SeatStatus =
	| "AVAILABLE"
	| "RESERVED"
	| "OCCUPIED"
	| "MAINTENANCE";
export type BookingStatus =
	| "PENDING"
	| "APPROVED"
	| "PAID"
	| "COMPLETED"
	| "REJECTED"
	| "CANCELLED"
	| "EXPIRED";
export type PaymentStatus =
	| "UNPAID"
	| "PENDING"
	| "SUCCEEDED"
	| "FAILED"
	| "REFUNDED";

export type DecimalLike = string | number;

export interface PaginationMeta {
	page: number;
	limit: number;
	total: number;
	totalPages: number;
}

export interface PaymentListMeta extends PaginationMeta {
	totalRevenue: number;
}

export interface ApiEnvelope<T, M = PaginationMeta> {
	success: boolean;
	statusCode?: number;
	message: string;
	data: T;
	meta?: M;
}

export interface User {
	id: string;
	name: string;
	email: string;
	phone?: string | null;
	university?: string | null;
	avatar?: string | null;
	role: Role;
	provider: AuthProvider;
	isBlocked: boolean;
	createdAt: string;
	updatedAt: string;
}

export interface AuthResult {
	token: string;
	accessToken: string;
	user: User;
}

export interface ManagerPublic {
	id: string;
	name: string;
	phone?: string | null;
	avatar?: string | null;
}

export interface HostelBase {
	id: string;
	managerId: string;
	name: string;
	slug: string;
	description: string;
	address: string;
	city: string;
	area: string;
	genderType: GenderType;
	admissionFee: DecimalLike;
	startingPrice: DecimalLike;
	images: string[];
	amenities: string[];
	rules: string[];
	isFeatured: boolean;
	isActive: boolean;
	approvalStatus: ApprovalStatus;
	createdAt: string;
	updatedAt: string;
}

export interface HostelSummary extends HostelBase {
	manager?: ManagerPublic;
	roomCount: number;
	reviewCount: number;
	averageRating: number;
}

export interface Seat {
	id: string;
	roomId: string;
	label: string;
	status: SeatStatus;
	createdAt: string;
	updatedAt: string;
}

export interface Room {
	id: string;
	hostelId: string;
	roomNumber: string;
	floor: number;
	type: RoomType;
	capacity: number;
	monthlyRent: DecimalLike;
	attachedBath: boolean;
	balcony: boolean;
	description?: string | null;
	isActive: boolean;
	createdAt: string;
	updatedAt: string;
}

export interface RoomWithSeats extends Room {
	seats: Seat[];
}

export interface SeatWithRoom extends Seat {
	room: {
		id: string;
		roomNumber: string;
		hostelId: string;
	};
}

export interface ReviewStudent {
	id: string;
	name: string;
	avatar?: string | null;
	university?: string | null;
}

export interface ReviewInHostel {
	id: string;
	studentId: string;
	hostelId: string;
	rating: number;
	comment: string;
	createdAt: string;
	updatedAt: string;
	student?: ReviewStudent;
}

export interface HostelDetails extends HostelBase {
	manager: ManagerPublic;
	rooms: RoomWithSeats[];
	reviews: ReviewInHostel[];
	reviewCount: number;
	averageRating: number;
}

export interface HostelManaged extends HostelBase {
	manager?: ManagerPublic;
	rooms: RoomWithSeats[];
	roomCount: number;
	totalSeats: number;
	availableSeats: number;
	reservedSeats: number;
	occupiedSeats: number;
	maintenanceSeats: number;
}

export interface HostelAdmin extends HostelManaged {
	manager: ManagerPublic;
	reviewCount: number;
	averageRating: number;
}

export interface Review {
	id: string;
	studentId: string;
	hostelId: string;
	rating: number;
	comment: string;
	createdAt: string;
	updatedAt: string;
	student?: ReviewStudent;
	hostel?: {
		id: string;
		name: string;
		slug: string;
		city: string;
		area: string;
	};
}

export interface Payment {
	id: string;
	bookingId: string;
	amount: DecimalLike;
	currency: string;
	status: PaymentStatus;
	stripeSessionId: string;
	stripePaymentIntentId?: string | null;
	paidAt?: string | null;
	createdAt: string;
	updatedAt: string;
}

export interface PaymentBooking {
	id: string;
	status: BookingStatus;
	paymentStatus: PaymentStatus;
	totalAmount: DecimalLike;
	moveInDate: string;
	durationMonths: number;
	endDate: string;
	paymentDeadline?: string | null;
	student?: {
		id: string;
		name: string;
		email: string;
		phone?: string | null;
		university?: string | null;
	};
	seat?: {
		id: string;
		label: string;
		room?: {
			id: string;
			roomNumber: string;
			hostel?: {
				id: string;
				name: string;
				city: string;
				area: string;
				managerId: string;
			};
		};
	};
}

export interface PaymentWithBooking extends Payment {
	booking: PaymentBooking;
}

export interface BookingSeat {
	id: string;
	label: string;
	status: SeatStatus;
	room: {
		id: string;
		roomNumber: string;
		floor: number;
		type: RoomType;
		monthlyRent: DecimalLike;
		hostelId: string;
		hostel: {
			id: string;
			name: string;
			slug: string;
			city: string;
			area: string;
			address: string;
			managerId: string;
			manager?: ManagerPublic;
		};
	};
}

export interface Booking {
	id: string;
	studentId: string;
	seatId: string;
	status: BookingStatus;
	paymentStatus: PaymentStatus;
	moveInDate: string;
	durationMonths: number;
	endDate: string;
	note?: string | null;
	monthlyRentSnapshot: DecimalLike;
	admissionFeeSnapshot: DecimalLike;
	totalAmount: DecimalLike;
	reviewedById?: string | null;
	reviewedAt?: string | null;
	rejectionReason?: string | null;
	paymentDeadline?: string | null;
	createdAt: string;
	updatedAt: string;
	student?: {
		id: string;
		name: string;
		email: string;
		phone?: string | null;
		university?: string | null;
		avatar?: string | null;
	};
	seat: BookingSeat;
	reviewedBy?: {
		id: string;
		name: string;
		role: Role;
	} | null;
	payments?: Payment[];
}

export interface BookingDetail extends Booking {
	payments: Payment[];
}

export interface BookingStatusCounts {
	PENDING: number;
	APPROVED: number;
	PAID: number;
	COMPLETED: number;
	REJECTED: number;
	CANCELLED: number;
	EXPIRED: number;
}

export interface ChartPoint {
	month: string;
	label: string;
	earnings: number;
	bookings: number;
}

export interface StudentStats {
	activeBooking: Booking | null;
	totalBookings: number;
	totalApplications: number;
	pendingApplications: number;
	totalPaid: number;
	bookingsByStatus: BookingStatusCounts;
	recentBookings: Booking[];
}

export interface ManagerStats {
	myHostels: {
		id: string;
		name: string;
		city: string;
		area: string;
		approvalStatus: ApprovalStatus;
		isActive: boolean;
		isFeatured: boolean;
	}[];
	totalHostels: number;
	totalRooms: number;
	totalSeats: number;
	availableSeats: number;
	reservedSeats: number;
	occupiedSeats: number;
	maintenanceSeats: number;
	pendingApplications: number;
	totalEarnings: number;
	bookingsByStatus: BookingStatusCounts;
	chart: ChartPoint[];
	recentBookings: Booking[];
}

export interface AdminStats {
	totalUsers: number;
	students: number;
	managers: number;
	admins: number;
	totalHostels: number;
	pendingHostels: number;
	totalRooms: number;
	totalSeats: number;
	totalBookings: number;
	totalPayments: number;
	totalRevenue: number;
	bookingsByStatus: BookingStatusCounts;
	chart: ChartPoint[];
	recentBookings: Booking[];
	recentPayments: PaymentWithBooking[];
}

export interface CheckoutSessionResult {
	url: string;
	sessionId: string;
	paymentId: string;
	bookingId: string;
	payment: PaymentWithBooking;
}
