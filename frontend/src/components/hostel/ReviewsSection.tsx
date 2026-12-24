"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
	Lock,
	MessageSquarePlus,
	Pencil,
	Star,
	Trash2,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { EmptyState } from "@/components/ui/EmptyState";
import { Modal } from "@/components/ui/Modal";
import { Spinner } from "@/components/ui/Spinner";
import { StarRating } from "@/components/ui/StarRating";
import { Textarea } from "@/components/ui/Textarea";
import { useAuth } from "@/context/AuthContext";
import { useFetch } from "@/hooks/useFetch";
import { api, getErrorMessage } from "@/lib/api";
import { formatDate, getInitials } from "@/lib/format";
import { reviewSchema, type ReviewFormValues } from "@/lib/validations";
import type {
	ApiEnvelope,
	Booking,
	HostelDetails,
	Review,
	ReviewInHostel,
} from "@/types";

export function ReviewsSection({
	hostel,
	onChanged,
}: {
	hostel: HostelDetails;
	onChanged: () => Promise<unknown>;
}) {
	const { user } = useAuth();
	const isStudent = user?.role === "STUDENT";
	const bookings = useFetch<Booking[]>(
		isStudent ? "/bookings/my?limit=100" : null,
		{ enabled: isStudent },
	);

	const [formOpen, setFormOpen] = useState(false);
	const [editingReview, setEditingReview] = useState<ReviewInHostel | null>(
		null,
	);
	const [deleteOpen, setDeleteOpen] = useState(false);
	const [deleting, setDeleting] = useState(false);
	const [serverError, setServerError] = useState<string | null>(null);

	const ownReview = user
		? hostel.reviews.find((review) => review.studentId === user.id) ?? null
		: null;
	const eligible = Boolean(
		bookings.data?.some(
			(booking) =>
				(booking.status === "PAID" || booking.status === "COMPLETED") &&
				booking.seat?.room?.hostel?.id === hostel.id,
		),
	);

	const {
		register,
		control,
		handleSubmit,
		reset,
		formState: { errors, isSubmitting },
	} = useForm<ReviewFormValues>({
		resolver: zodResolver(reviewSchema),
		defaultValues: { rating: 0, comment: "" },
	});

	useEffect(() => {
		if (formOpen) {
			if (editingReview) {
				reset({
					rating: editingReview.rating,
					comment: editingReview.comment,
				});
			} else {
				reset({ rating: 0, comment: "" });
			}
			setServerError(null);
		}
	}, [formOpen, editingReview, reset]);

	const openCreate = () => {
		setEditingReview(null);
		setFormOpen(true);
	};

	const openEdit = (review: ReviewInHostel) => {
		setEditingReview(review);
		setFormOpen(true);
	};

	const onSubmit = async (values: ReviewFormValues) => {
		setServerError(null);
		try {
			if (editingReview) {
				await api.patch<ApiEnvelope<Review>>(`/reviews/${editingReview.id}`, {
					rating: values.rating,
					comment: values.comment.trim(),
				});
				toast.success("Your review has been updated.");
			} else {
				await api.post<ApiEnvelope<Review>>("/reviews", {
					hostelId: hostel.id,
					rating: values.rating,
					comment: values.comment.trim(),
				});
				toast.success("Thanks for sharing your review!");
			}
			await onChanged();
			setFormOpen(false);
		} catch (error) {
			const message = getErrorMessage(error);
			setServerError(message);
			toast.error(message);
		}
	};

	const handleDelete = async () => {
		if (!ownReview) return;
		setDeleting(true);
		try {
			await api.delete<ApiEnvelope<{ id: string; deleted: boolean }>>(
				`/reviews/${ownReview.id}`,
			);
			toast.success("Your review has been deleted.");
			setDeleteOpen(false);
			await onChanged();
		} catch (error) {
			toast.error(getErrorMessage(error));
		} finally {
			setDeleting(false);
		}
	};

	const averageRating = Number(hostel.averageRating ?? 0);

	return (
		<section id="reviews" className="scroll-mt-24">
			<div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
				<div>
					<h2 className="text-xl font-bold tracking-tight text-ink-900">
						Student reviews
					</h2>
					<p className="mt-1 text-sm text-ink-500">
						Honest feedback from students who stayed here.
					</p>
				</div>
				<div className="flex items-center gap-3 rounded-2xl border border-ink-200 bg-white px-4 py-3 shadow-card">
					<p className="text-2xl font-bold text-ink-900">
						{hostel.reviewCount > 0 ? averageRating.toFixed(1) : "New"}
					</p>
					<div>
						<StarRating value={averageRating} size="sm" />
						<p className="mt-0.5 text-xs text-ink-500">
							{hostel.reviewCount}{" "}
							{hostel.reviewCount === 1 ? "review" : "reviews"}
						</p>
					</div>
				</div>
			</div>

			<div className="mt-4">
				{user ? (
					isStudent ? (
						ownReview ? (
							<div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-200 bg-brand-50/60 px-4 py-3">
								<p className="text-sm font-medium text-brand-900">
									You have already reviewed this hostel.
								</p>
								<div className="flex flex-wrap gap-2">
									<Button
										variant="outline"
										size="sm"
										onClick={() => openEdit(ownReview)}
									>
										<Pencil className="h-3.5 w-3.5" />
										Edit review
									</Button>
									<Button
										variant="outline"
										size="sm"
										className="text-rose-700 hover:border-rose-200 hover:bg-rose-50"
										onClick={() => setDeleteOpen(true)}
									>
										<Trash2 className="h-3.5 w-3.5" />
										Delete
									</Button>
								</div>
							</div>
						) : bookings.loading ? (
							<div className="flex items-center gap-2 rounded-2xl border border-ink-200 bg-white px-4 py-3 text-sm text-ink-500">
								<Spinner label="Checking your stay history…" />
							</div>
						) : eligible ? (
							<Button variant="primary" size="sm" onClick={openCreate}>
								<MessageSquarePlus className="h-4 w-4" />
								Write a review
							</Button>
						) : (
							<div className="flex items-start gap-2.5 rounded-2xl border border-ink-200 bg-white px-4 py-3 text-sm text-ink-500">
								<Lock className="mt-0.5 h-4 w-4 shrink-0 text-ink-400" />
								<span>
									Only students with a paid or completed booking at this
									hostel can leave a review.
								</span>
							</div>
						)
					) : (
						<div className="flex items-start gap-2.5 rounded-2xl border border-ink-200 bg-white px-4 py-3 text-sm text-ink-500">
							<Lock className="mt-0.5 h-4 w-4 shrink-0 text-ink-400" />
							<span>Reviews can only be written by students.</span>
						</div>
					)
				) : (
					<p className="rounded-2xl border border-ink-200 bg-white px-4 py-3 text-sm text-ink-500">
						<Link
							href={`/login?redirect=${encodeURIComponent(`/hostels/${hostel.id}#reviews`)}`}
							className="font-semibold text-brand-700 hover:underline"
						>
							Log in
						</Link>{" "}
						as a student with a completed stay to write a review.
					</p>
				)}
			</div>

			<div className="mt-5 space-y-3">
				{hostel.reviews.length === 0 ? (
					<EmptyState
						icon={Star}
						title="No reviews yet"
						description="Be the first student to share your experience at this hostel after your stay."
					/>
				) : (
					hostel.reviews.map((review) => {
						const isOwn = review.studentId === user?.id;
						return (
							<article
								key={review.id}
								className="rounded-2xl border border-ink-200 bg-white p-5 shadow-card"
							>
								<div className="flex flex-wrap items-start justify-between gap-3">
									<div className="flex items-center gap-3">
										<span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-100 text-xs font-bold text-brand-800">
											{review.student?.avatar ? (
												<img
													src={review.student.avatar}
													alt={review.student.name}
													className="h-full w-full object-cover"
												/>
											) : (
												getInitials(review.student?.name)
											)}
										</span>
										<div>
											<div className="flex flex-wrap items-center gap-2">
												<p className="text-sm font-semibold text-ink-900">
													{review.student?.name ?? "Student"}
												</p>
												{isOwn ? (
													<Badge tone="teal" className="!py-0.5 !text-[10px]">
														Your review
													</Badge>
												) : null}
											</div>
											<p className="mt-0.5 text-xs text-ink-400">
												{formatDate(review.createdAt)}
											</p>
										</div>
									</div>
									<StarRating value={review.rating} size="sm" />
								</div>
								<p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-ink-600">
									{review.comment}
								</p>
							</article>
						);
					})
				)}
			</div>

			<Modal
				open={formOpen}
				onClose={() => {
					if (!isSubmitting) setFormOpen(false);
				}}
				title={editingReview ? "Edit your review" : "Write a review"}
				description={`Share your experience at ${hostel.name}.`}
				size="md"
				closeOnBackdrop={!isSubmitting}
				footer={
					<>
						<Button
							variant="outline"
							onClick={() => setFormOpen(false)}
							disabled={isSubmitting}
						>
							Cancel
						</Button>
						<Button
							type="submit"
							form="review-form"
							loading={isSubmitting}
						>
							{editingReview ? "Save changes" : "Publish review"}
						</Button>
					</>
				}
			>
				<form
					id="review-form"
					onSubmit={handleSubmit(onSubmit)}
					className="space-y-4"
					noValidate
				>
					<div>
						<p className="mb-1.5 block text-sm font-medium text-ink-800">
							Your rating <span className="text-rose-500">*</span>
						</p>
						<Controller
							name="rating"
							control={control}
							render={({ field }) => (
								<StarRating
									value={field.value}
									onChange={field.onChange}
									size="lg"
								/>
							)}
						/>
						{errors.rating ? (
							<p className="mt-1 text-xs font-medium text-rose-600">
								{errors.rating.message}
							</p>
						) : null}
					</div>
					<Textarea
						label="Your review"
						rows={4}
						required
						placeholder="What did you like? How were the rooms, food and facilities?"
						error={errors.comment?.message}
						{...register("comment")}
					/>
					{serverError ? (
						<div
							role="alert"
							className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
						>
							{serverError}
						</div>
					) : null}
				</form>
			</Modal>

			<ConfirmModal
				open={deleteOpen}
				onClose={() => setDeleteOpen(false)}
				onConfirm={handleDelete}
				title="Delete your review?"
				description="This will permanently remove your review from this hostel. You can write a new one later if you still have an eligible booking."
				confirmLabel="Delete review"
				loading={deleting}
			/>
		</section>
	);
}
