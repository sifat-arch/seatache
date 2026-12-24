import { z } from "zod";

const isHttpUrl = (value: string) => {
	try {
		const url = new URL(value);
		return url.protocol === "http:" || url.protocol === "https:";
	} catch {
		return false;
	}
};

const emailField = z
	.string()
	.trim()
	.min(1, "Email is required")
	.email("Please provide a valid email address");

export const loginSchema = z.object({
	email: emailField,
	password: z.string().min(1, "Password is required"),
});
export type LoginFormValues = z.infer<typeof loginSchema>;

export const registerSchema = z.object({
	name: z
		.string()
		.trim()
		.min(2, "Name must be at least 2 characters long")
		.max(100, "Name must be at most 100 characters long"),
	email: emailField,
	password: z
		.string()
		.min(6, "Password must be at least 6 characters long")
		.max(72, "Password must be at most 72 characters long"),
	phone: z
		.string()
		.trim()
		.max(30, "Phone number is too long")
		.optional()
		.or(z.literal("")),
});
export type RegisterFormValues = z.infer<typeof registerSchema>;

export const profileSchema = z.object({
	name: z
		.string()
		.trim()
		.min(2, "Name must be at least 2 characters long")
		.max(100, "Name must be at most 100 characters long"),
	phone: z.string().trim().max(30, "Phone number is too long"),
	university: z
		.string()
		.trim()
		.max(150, "University name is too long"),
	avatar: z
		.string()
		.trim()
		.max(2048, "Avatar URL is too long")
		.refine(
			(value) => value === "" || isHttpUrl(value),
			"Avatar must be a valid http(s) URL",
		),
});
export type ProfileFormValues = z.infer<typeof profileSchema>;

const listFromText = (value: string, separator: RegExp) =>
	value
		.split(separator)
		.map((item) => item.trim())
		.filter(Boolean);

export const hostelFormSchema = z.object({
	name: z
		.string()
		.trim()
		.min(2, "Hostel name must be at least 2 characters long")
		.max(120, "Hostel name must be at most 120 characters long"),
	description: z
		.string()
		.trim()
		.min(10, "Description must be at least 10 characters long")
		.max(5000, "Description is too long"),
	address: z
		.string()
		.trim()
		.min(3, "Address must be at least 3 characters long")
		.max(300, "Address is too long"),
	city: z
		.string()
		.trim()
		.min(2, "City must be at least 2 characters long")
		.max(80, "City is too long"),
	area: z
		.string()
		.trim()
		.min(2, "Area must be at least 2 characters long")
		.max(100, "Area is too long"),
	genderType: z.enum(["MALE", "FEMALE", "COED"], {
		error: "Please select a gender type",
	}),
	admissionFee: z
		.number({ error: "Admission fee is required" })
		.min(0, "Admission fee cannot be negative")
		.max(99_999_999, "Admission fee is too large"),
	imagesText: z
		.string()
		.optional()
		.or(z.literal(""))
		.superRefine((value, ctx) => {
			const lines = listFromText(value ?? "", /\r?\n/);
			if (lines.length > 10) {
				ctx.addIssue({
					code: "custom",
					message: "At most 10 images are allowed",
				});
				return;
			}
			if (lines.some((line) => !isHttpUrl(line))) {
				ctx.addIssue({
					code: "custom",
					message: "Each image must be a valid http(s) URL (one per line)",
				});
			}
		}),
	amenitiesText: z
		.string()
		.optional()
		.or(z.literal(""))
		.superRefine((value, ctx) => {
			const items = listFromText(value ?? "", /[\n,]/);
			if (items.length > 30) {
				ctx.addIssue({
					code: "custom",
					message: "At most 30 amenities are allowed",
				});
			}
			if (items.some((item) => item.length > 50)) {
				ctx.addIssue({
					code: "custom",
					message: "Each amenity must be at most 50 characters long",
				});
			}
		}),
	rulesText: z
		.string()
		.optional()
		.or(z.literal(""))
		.superRefine((value, ctx) => {
			const items = listFromText(value ?? "", /\r?\n/);
			if (items.length > 30) {
				ctx.addIssue({
					code: "custom",
					message: "At most 30 rules are allowed",
				});
			}
			if (items.some((item) => item.length > 300)) {
				ctx.addIssue({
					code: "custom",
					message: "Each rule must be at most 300 characters long",
				});
			}
		}),
});
export type HostelFormValues = z.infer<typeof hostelFormSchema>;

export const hostelPayloadFromForm = (values: HostelFormValues) => ({
	name: values.name.trim(),
	description: values.description.trim(),
	address: values.address.trim(),
	city: values.city.trim(),
	area: values.area.trim(),
	genderType: values.genderType,
	admissionFee: values.admissionFee,
	images: listFromText(values.imagesText ?? "", /\r?\n/),
	amenities: listFromText(values.amenitiesText ?? "", /[\n,]/),
	rules: listFromText(values.rulesText ?? "", /\r?\n/),
});

const roomBaseShape = {
	roomNumber: z
		.string()
		.trim()
		.min(1, "Room number is required")
		.max(20, "Room number must be at most 20 characters long"),
	floor: z
		.number({ error: "Floor is required" })
		.int("Floor must be a whole number")
		.min(-5, "Floor is too low")
		.max(200, "Floor is too high"),
	type: z.enum(["SINGLE", "DOUBLE", "TRIPLE", "SHARED"], {
		error: "Please select a room type",
	}),
	monthlyRent: z
		.number({ error: "Monthly rent is required" })
		.positive("Monthly rent must be greater than 0")
		.max(99_999_999, "Monthly rent is too large"),
	attachedBath: z.boolean(),
	balcony: z.boolean(),
	description: z
		.string()
		.trim()
		.max(1000, "Description is too long")
		.optional()
		.or(z.literal("")),
};

export const roomCreateSchema = z.object({
	...roomBaseShape,
	capacity: z
		.number({ error: "Capacity is required" })
		.int("Capacity must be a whole number")
		.min(1, "Capacity must be at least 1")
		.max(52, "Capacity can be at most 52 seats per room"),
});
export type RoomCreateFormValues = z.infer<typeof roomCreateSchema>;

export const roomUpdateSchema = z.object(roomBaseShape);
export type RoomUpdateFormValues = z.infer<typeof roomUpdateSchema>;

export const bookingCreateSchema = z.object({
	moveInDate: z
		.string()
		.min(1, "Move-in date is required")
		.refine((value) => {
			const date = new Date(`${value}T00:00:00`);
			if (Number.isNaN(date.getTime())) return false;
			const today = new Date();
			today.setHours(0, 0, 0, 0);
			return date >= today;
		}, "Move-in date cannot be in the past"),
	durationMonths: z
		.number({ error: "Duration is required" })
		.int("Duration must be a whole number of months")
		.min(1, "Duration must be between 1 and 12 months")
		.max(12, "Duration must be between 1 and 12 months"),
	note: z
		.string()
		.trim()
		.max(1000, "Note must be at most 1000 characters long")
		.optional()
		.or(z.literal("")),
});
export type BookingCreateFormValues = z.infer<typeof bookingCreateSchema>;

export const bookingUpdateSchema = z.object({
	moveInDate: z
		.string()
		.min(1, "Move-in date is required")
		.refine((value) => {
			const date = new Date(`${value}T00:00:00`);
			if (Number.isNaN(date.getTime())) return false;
			const today = new Date();
			today.setHours(0, 0, 0, 0);
			return date >= today;
		}, "Move-in date cannot be in the past"),
	note: z
		.string()
		.trim()
		.max(1000, "Note must be at most 1000 characters long")
		.optional()
		.or(z.literal("")),
});
export type BookingUpdateFormValues = z.infer<typeof bookingUpdateSchema>;

export const rejectBookingSchema = z.object({
	reason: z
		.string()
		.trim()
		.min(1, "A rejection reason is required")
		.max(500, "Rejection reason must be at most 500 characters"),
});
export type RejectBookingFormValues = z.infer<typeof rejectBookingSchema>;

export const reviewSchema = z.object({
	rating: z
		.number({ error: "Please select a rating" })
		.int()
		.min(1, "Please select a rating from 1 to 5 stars")
		.max(5, "Please select a rating from 1 to 5 stars"),
	comment: z
		.string()
		.trim()
		.min(3, "Comment must be at least 3 characters long")
		.max(1000, "Comment must be at most 1000 characters"),
});
export type ReviewFormValues = z.infer<typeof reviewSchema>;

export const seatRenameSchema = z.object({
	label: z
		.string()
		.trim()
		.min(1, "Seat label is required")
		.max(20, "Seat label must be at most 20 characters long"),
});
export type SeatRenameFormValues = z.infer<typeof seatRenameSchema>;
