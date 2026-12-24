import type {
	ApprovalStatus,
	BookingStatus,
	DecimalLike,
	GenderType,
	PaymentStatus,
	Role,
	RoomType,
	SeatStatus,
} from "@/types";

export const SITE_NAME = "SeatLagbe";
export const SITE_TAGLINE = "Hostel Seat Booking System";

export const ROLE_LABELS: Record<Role, string> = {
	STUDENT: "Student",
	MANAGER: "Hostel Manager",
	ADMIN: "Admin",
};

export const GENDER_LABELS: Record<GenderType, string> = {
	MALE: "Male only",
	FEMALE: "Female only",
	COED: "Co-ed",
};

export const ROOM_TYPE_LABELS: Record<RoomType, string> = {
	SINGLE: "Single",
	DOUBLE: "Double",
	TRIPLE: "Triple",
	SHARED: "Shared",
};

export const APPROVAL_STATUS_LABELS: Record<ApprovalStatus, string> = {
	PENDING: "Pending approval",
	APPROVED: "Approved",
	REJECTED: "Rejected",
};

export const SEAT_STATUS_LABELS: Record<SeatStatus, string> = {
	AVAILABLE: "Available",
	RESERVED: "Reserved",
	OCCUPIED: "Occupied",
	MAINTENANCE: "Maintenance",
};

export const BOOKING_STATUS_LABELS: Record<BookingStatus, string> = {
	PENDING: "Pending",
	APPROVED: "Approved",
	PAID: "Paid",
	COMPLETED: "Completed",
	REJECTED: "Rejected",
	CANCELLED: "Cancelled",
	EXPIRED: "Expired",
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
	UNPAID: "Unpaid",
	PENDING: "Pending",
	SUCCEEDED: "Succeeded",
	FAILED: "Failed",
	REFUNDED: "Refunded",
};

export const GENDER_OPTIONS: GenderType[] = ["MALE", "FEMALE", "COED"];
export const ROOM_TYPE_OPTIONS: RoomType[] = [
	"SINGLE",
	"DOUBLE",
	"TRIPLE",
	"SHARED",
];
export const ROLE_OPTIONS: Role[] = ["STUDENT", "MANAGER", "ADMIN"];
export const APPROVAL_OPTIONS: ApprovalStatus[] = [
	"PENDING",
	"APPROVED",
	"REJECTED",
];
export const BOOKING_STATUS_OPTIONS: BookingStatus[] = [
	"PENDING",
	"APPROVED",
	"PAID",
	"COMPLETED",
	"REJECTED",
	"CANCELLED",
	"EXPIRED",
];
export const PAYMENT_STATUS_OPTIONS: PaymentStatus[] = [
	"PENDING",
	"SUCCEEDED",
	"FAILED",
	"REFUNDED",
	"UNPAID",
];

export const AMENITY_OPTIONS = [
	"WiFi",
	"Meals",
	"Laundry",
	"Study Room",
	"CCTV",
	"Generator",
	"Parking",
	"Air Conditioning",
	"Gym",
	"Security",
];

export const CITY_OPTIONS = [
	"Dhaka",
	"Chattogram",
	"Khulna",
	"Sylhet",
	"Rajshahi",
	"Barishal",
	"Rangpur",
	"Mymensingh",
];

export const SORT_OPTIONS = [
	{ value: "newest", label: "Newest first" },
	{ value: "price_asc", label: "Price: low to high" },
	{ value: "price_desc", label: "Price: high to low" },
	{ value: "name", label: "Name (A–Z)" },
];

export const DASHBOARD_BY_ROLE: Record<Role, string> = {
	STUDENT: "/dashboard/student",
	MANAGER: "/dashboard/manager",
	ADMIN: "/dashboard/admin",
};

export function getDashboardPath(role?: Role | null): string {
	if (!role) return "/login";
	return DASHBOARD_BY_ROLE[role] ?? "/dashboard";
}

export function getRoleLabel(role?: Role | null): string {
	if (!role) return "";
	return ROLE_LABELS[role] ?? role;
}

export function getGenderLabel(gender?: GenderType | null): string {
	if (!gender) return "";
	return GENDER_LABELS[gender] ?? gender;
}

export function getRoomTypeLabel(type?: RoomType | null): string {
	if (!type) return "";
	return ROOM_TYPE_LABELS[type] ?? type;
}

export function getSeatStatusLabel(status?: SeatStatus | null): string {
	if (!status) return "";
	return SEAT_STATUS_LABELS[status] ?? status;
}

export function getBookingStatusLabel(status?: BookingStatus | null): string {
	if (!status) return "";
	return BOOKING_STATUS_LABELS[status] ?? status;
}

export function getPaymentStatusLabel(status?: PaymentStatus | null): string {
	if (!status) return "";
	return PAYMENT_STATUS_LABELS[status] ?? status;
}

export function getApprovalStatusLabel(status?: ApprovalStatus | null): string {
	if (!status) return "";
	return APPROVAL_STATUS_LABELS[status] ?? status;
}

export function toNumber(value: DecimalLike | null | undefined): number {
	const numeric = Number(value ?? 0);
	return Number.isFinite(numeric) ? numeric : 0;
}
