import { z } from "zod";
import { ApprovalStatus, GenderType } from "../../../generated/prisma/enums.js";
import {
	emptyToUndefined,
	limitQueryField,
	moneyField,
	optionalQueryNumber,
	optionalQueryString,
	pageQueryField,
} from "../../utils/validation.js";

const imageUrlField = z
	.string()
	.trim()
	.max(2048, "Image URL is too long")
	.refine(
		(value) => /^https?:\/\//i.test(value) && z.url().safeParse(value).success,
		"Each image must be a valid http(s) URL",
	);

const createHostelShape = {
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
	genderType: z.enum(GenderType, {
		error: "Gender type must be MALE, FEMALE, or COED.",
	}),
	admissionFee: moneyField(),
	images: z.array(imageUrlField).max(10, "At most 10 images are allowed"),
	amenities: z
		.array(z.string().trim().min(1, "Amenity cannot be empty").max(50))
		.max(30, "At most 30 amenities are allowed"),
	rules: z
		.array(z.string().trim().min(1, "Rule cannot be empty").max(300))
		.max(30, "At most 30 rules are allowed"),
};

const CreateHostelZodSchema = z
	.object({
		...createHostelShape,
		images: createHostelShape.images.optional().default([]),
		amenities: createHostelShape.amenities.optional().default([]),
		rules: createHostelShape.rules.optional().default([]),
	})
	.strict();

const UpdateHostelZodSchema = z
	.object({
		name: createHostelShape.name.optional(),
		description: createHostelShape.description.optional(),
		address: createHostelShape.address.optional(),
		city: createHostelShape.city.optional(),
		area: createHostelShape.area.optional(),
		genderType: createHostelShape.genderType.optional(),
		admissionFee: createHostelShape.admissionFee.optional(),
		images: createHostelShape.images.optional(),
		amenities: createHostelShape.amenities.optional(),
		rules: createHostelShape.rules.optional(),
	})
	.strict()
	.refine((data) => Object.keys(data).length > 0, {
		message: "At least one hostel field must be provided.",
	});

const parseAmenities = (value: unknown) => {
	if (value === undefined || value === null || value === "") return undefined;

	const rawValues = Array.isArray(value) ? value : [value];
	const parsed = rawValues
		.flatMap((item) => String(item).split(","))
		.map((item) => item.trim())
		.filter(Boolean);

	return parsed.length > 0 ? parsed : undefined;
};

const HostelListQueryZodSchema = z
	.object({
		search: optionalQueryString(100),
		city: optionalQueryString(80),
		genderType: z.preprocess(emptyToUndefined, z.enum(GenderType).optional()),
		minPrice: optionalQueryNumber(),
		maxPrice: optionalQueryNumber(),
		amenities: z.preprocess(
			parseAmenities,
			z
				.array(z.string().max(50))
				.max(30, "Too many amenity filters")
				.optional(),
		),
		sort: z.preprocess(
			emptyToUndefined,
			z
				.enum(["newest", "price_asc", "price_desc", "name"], {
					error: "Sort must be newest, price_asc, price_desc, or name.",
				})
				.default("newest"),
		),
		page: pageQueryField(),
		limit: limitQueryField(12, 50),
	})
	.refine(
		(data) =>
			data.minPrice === undefined ||
			data.maxPrice === undefined ||
			data.minPrice <= data.maxPrice,
		{
			message: "minPrice cannot be greater than maxPrice.",
			path: ["minPrice"],
		},
	);

const AdminHostelListQueryZodSchema = z.object({
	search: optionalQueryString(100),
	approvalStatus: z.preprocess(
		emptyToUndefined,
		z.enum(ApprovalStatus).optional(),
	),
	isActive: z.preprocess(
		emptyToUndefined,
		z
			.enum(["true", "false"], {
				error: "isActive must be true or false.",
			})
			.transform((value) => value === "true")
			.optional(),
	),
	page: pageQueryField(),
	limit: limitQueryField(20, 100),
});

const AdminUpdateHostelZodSchema = z
	.object({
		approvalStatus: z.enum(ApprovalStatus).optional(),
		isFeatured: z.boolean("isFeatured must be true or false.").optional(),
		isActive: z.boolean("isActive must be true or false.").optional(),
	})
	.strict()
	.refine((data) => Object.keys(data).length > 0, {
		message: "Provide at least one of approvalStatus, isFeatured, or isActive.",
	});

export const HostelValidation = {
	CreateHostelZodSchema,
	UpdateHostelZodSchema,
	HostelListQueryZodSchema,
	AdminHostelListQueryZodSchema,
	AdminUpdateHostelZodSchema,
};
