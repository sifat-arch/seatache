import { z } from "zod";

/**
 * Query strings turn an omitted filter into "" when the frontend serialises an
 * empty input. Treat blank values as "not provided" instead of failing validation.
 */
export const emptyToUndefined = (value: unknown) => {
	if (typeof value === "string" && value.trim() === "") {
		return undefined;
	}
	return value;
};

export const pageQueryField = () =>
	z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).default(1));

export const limitQueryField = (defaultLimit = 20, maxLimit = 100) =>
	z.preprocess(
		emptyToUndefined,
		z.coerce.number().int().min(1).max(maxLimit).default(defaultLimit),
	);

export const optionalQueryString = (maxLength = 100) =>
	z.preprocess(emptyToUndefined, z.string().trim().max(maxLength).optional());

export const optionalQueryNumber = (maxValue = 99999999.99) =>
	z.preprocess(
		emptyToUndefined,
		z.coerce.number().min(0).max(maxValue).optional(),
	);

export const moneyField = (options?: { positive?: boolean }) => {
	const base = options?.positive
		? z.number().positive("Amount must be greater than 0")
		: z.number().min(0, "Amount cannot be negative");

	return base
		.max(99999999.99, "Amount is too large")
		.transform((value) => Math.round(value * 100) / 100);
};
