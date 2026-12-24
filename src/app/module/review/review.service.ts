import httpStatus from "http-status";
import { BookingStatus } from "../../../generated/prisma/enums.js";
import { Prisma } from "../../../generated/prisma/client.js";
import { prisma } from "../../lib/prisma.js";
import { AppError } from "../../utils/AppError.js";
import type { IRequestUser } from "../auth/auth.interface.js";
import type {
	ICreateReviewPayload,
	IUpdateReviewPayload,
} from "./review.interface.js";

const reviewInclude = {
	student: {
		select: { id: true, name: true, avatar: true, university: true },
	},
	hostel: {
		select: { id: true, name: true, slug: true, city: true, area: true },
	},
} satisfies Prisma.ReviewInclude;

const createReview = async (
	user: IRequestUser,
	payload: ICreateReviewPayload,
) => {
	const hostel = await prisma.hostel.findUnique({
		where: { id: payload.hostelId },
		select: { id: true },
	});

	if (!hostel) {
		throw new AppError(httpStatus.NOT_FOUND, "Hostel not found.");
	}

	// Review eligibility: the student must have paid for (or completed) a
	// booking at this hostel.
	const eligibleBooking = await prisma.booking.findFirst({
		where: {
			studentId: user.userId,
			status: { in: [BookingStatus.PAID, BookingStatus.COMPLETED] },
			seat: { room: { hostelId: payload.hostelId } },
		},
		select: { id: true },
	});

	if (!eligibleBooking) {
		throw new AppError(
			httpStatus.FORBIDDEN,
			"You can only review a hostel after completing payment for a booking there.",
		);
	}

	const existingReview = await prisma.review.findUnique({
		where: {
			studentId_hostelId: {
				studentId: user.userId,
				hostelId: payload.hostelId,
			},
		},
		select: { id: true },
	});

	if (existingReview) {
		throw new AppError(
			httpStatus.CONFLICT,
			"You have already reviewed this hostel. Edit your existing review instead.",
		);
	}

	try {
		return await prisma.review.create({
			data: {
				studentId: user.userId,
				hostelId: payload.hostelId,
				rating: payload.rating,
				comment: payload.comment,
			},
			include: reviewInclude,
		});
	} catch (error) {
		if (
			error instanceof Prisma.PrismaClientKnownRequestError &&
			error.code === "P2002"
		) {
			throw new AppError(
				httpStatus.CONFLICT,
				"You have already reviewed this hostel. Edit your existing review instead.",
			);
		}
		throw error;
	}
};

const updateReview = async (
	user: IRequestUser,
	reviewId: string,
	payload: IUpdateReviewPayload,
) => {
	const review = await prisma.review.findUnique({
		where: { id: reviewId },
		select: { id: true, studentId: true },
	});

	if (!review) {
		throw new AppError(httpStatus.NOT_FOUND, "Review not found.");
	}

	if (review.studentId !== user.userId) {
		throw new AppError(
			httpStatus.FORBIDDEN,
			"You can only edit your own review.",
		);
	}

	const data: Prisma.ReviewUpdateInput = {};
	if (payload.rating !== undefined) data.rating = payload.rating;
	if (payload.comment !== undefined) data.comment = payload.comment;

	if (Object.keys(data).length === 0) {
		throw new AppError(
			httpStatus.BAD_REQUEST,
			"Provide at least one of rating or comment to update.",
		);
	}

	return prisma.review.update({
		where: { id: reviewId },
		data,
		include: reviewInclude,
	});
};

const deleteReview = async (user: IRequestUser, reviewId: string) => {
	const review = await prisma.review.findUnique({
		where: { id: reviewId },
		select: { id: true, studentId: true },
	});

	if (!review) {
		throw new AppError(httpStatus.NOT_FOUND, "Review not found.");
	}

	if (review.studentId !== user.userId) {
		throw new AppError(
			httpStatus.FORBIDDEN,
			"You can only delete your own review.",
		);
	}

	await prisma.review.delete({ where: { id: reviewId } });

	return { id: reviewId, deleted: true };
};

export const ReviewService = {
	createReview,
	updateReview,
	deleteReview,
};
