"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Building2, ImageIcon, Plus, Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { api, getErrorMessage } from "@/lib/api";
import {
	AMENITY_OPTIONS,
	CITY_OPTIONS,
	GENDER_LABELS,
	GENDER_OPTIONS,
} from "@/lib/constants";
import {
	hostelFormSchema,
	hostelPayloadFromForm,
	type HostelFormValues,
} from "@/lib/validations";
import type {
	ApiEnvelope,
	GenderType,
	HostelManaged,
} from "@/types";

export function HostelForm({
	mode,
	hostel,
}: {
	mode: "create" | "edit";
	hostel?: HostelManaged;
}) {
	const router = useRouter();
	const [serverError, setServerError] = useState<string | null>(null);

	const {
		register,
		handleSubmit,
		watch,
		setValue,
		getValues,
		formState: { errors, isSubmitting },
	} = useForm<HostelFormValues>({
		resolver: zodResolver(hostelFormSchema),
		defaultValues: hostel
			? {
					name: hostel.name,
					description: hostel.description,
					address: hostel.address,
					city: hostel.city,
					area: hostel.area,
					genderType: hostel.genderType,
					admissionFee: Number(hostel.admissionFee),
					imagesText: (hostel.images ?? []).join("\n"),
					amenitiesText: (hostel.amenities ?? []).join("\n"),
					rulesText: (hostel.rules ?? []).join("\n"),
				}
			: {
					name: "",
					description: "",
					address: "",
					city: "",
					area: "",
					genderType: "COED",
					admissionFee: 50,
					imagesText: "",
					amenitiesText: "",
					rulesText: "",
				},
	});

	const amenitiesValue = watch("amenitiesText") ?? "";
	const currentAmenities = amenitiesValue
		.split(/[\n,]/)
		.map((item) => item.trim())
		.filter(Boolean);

	const toggleAmenity = (amenity: string) => {
		const has = currentAmenities.includes(amenity);
		const next = has
			? currentAmenities.filter((item) => item !== amenity)
			: [...currentAmenities, amenity];
		setValue("amenitiesText", next.join("\n"), {
			shouldDirty: true,
			shouldValidate: true,
		});
	};

	const imagesText = watch("imagesText") ?? "";
	const imagePreview = imagesText
		.split(/\r?\n/)
		.map((line) => line.trim())
		.filter((line) => /^https?:\/\//i.test(line));

	const onSubmit = async (values: HostelFormValues) => {
		setServerError(null);
		const payload = hostelPayloadFromForm(values);
		try {
			if (mode === "edit" && hostel) {
				await api.patch<ApiEnvelope<HostelManaged>>(
					`/hostels/${hostel.id}`,
					payload,
				);
				toast.success("Hostel updated successfully.");
			} else {
				await api.post<ApiEnvelope<HostelManaged>>("/hostels", payload);
				toast.success(
					"Hostel created! It is pending admin approval before it appears publicly.",
				);
			}
			router.push("/dashboard/manager/hostels");
		} catch (error) {
			const message = getErrorMessage(error, "Could not save this hostel.");
			setServerError(message);
			toast.error(message);
		}
	};

	return (
		<form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
			{mode === "create" ? (
				<div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3.5 text-sm text-amber-900">
					<Building2 className="mt-0.5 h-4 w-4 shrink-0" />
					<p>
						New hostels start as{" "}
						<span className="font-semibold">Pending approval</span>. After you
						create the hostel and add rooms, an admin will review it before it
						appears on the public listing.
					</p>
				</div>
			) : null}

			<section className="rounded-2xl border border-ink-200 bg-white p-5 shadow-card sm:p-6">
				<h2 className="text-base font-semibold text-ink-900">
					Basic information
				</h2>
				<div className="mt-4 space-y-4">
					<Input
						label="Hostel name"
						required
						placeholder="e.g. Green View Boys Hostel"
						error={errors.name?.message}
						{...register("name")}
					/>
					<Textarea
						label="Description"
						required
						rows={4}
						placeholder="Describe the hostel, its atmosphere, nearby universities and what makes it a great place to stay."
						hint="At least 10 characters. Shown on the hostel details page."
						error={errors.description?.message}
						{...register("description")}
					/>
					<div className="grid gap-4 sm:grid-cols-2">
						<Input
							label="City"
							required
							list="city-options"
							placeholder="e.g. Dhaka"
							error={errors.city?.message}
							{...register("city")}
						/>
						<datalist id="city-options">
							{CITY_OPTIONS.map((city) => (
								<option key={city} value={city} />
							))}
						</datalist>
						<Input
							label="Area"
							required
							placeholder="e.g. Nilkhet"
							error={errors.area?.message}
							{...register("area")}
						/>
					</div>
					<Input
						label="Street address"
						required
						placeholder="House, road, landmark"
						error={errors.address?.message}
						{...register("address")}
					/>
					<div className="grid gap-4 sm:grid-cols-2">
						<Select
							label="Gender type"
							required
							error={errors.genderType?.message}
							{...register("genderType")}
						>
							{GENDER_OPTIONS.map((gender: GenderType) => (
								<option key={gender} value={gender}>
									{GENDER_LABELS[gender]}
								</option>
							))}
						</Select>
						<Input
							label="Admission fee (USD)"
							type="number"
							min={0}
							step="0.01"
							required
							hint="One-time fee added to the first month's rent."
							error={errors.admissionFee?.message}
							{...register("admissionFee", { valueAsNumber: true })}
						/>
					</div>
				</div>
			</section>

			<section className="rounded-2xl border border-ink-200 bg-white p-5 shadow-card sm:p-6">
				<h2 className="text-base font-semibold text-ink-900">
					Photos &amp; facilities
				</h2>
				<div className="mt-4 space-y-4">
					<Textarea
						label="Image URLs (one per line, up to 10)"
						rows={4}
						placeholder={"https://example.com/hostel-front.jpg\nhttps://example.com/room.jpg"}
						hint="Each URL must start with http:// or https://. The first image is used as the cover photo."
						error={errors.imagesText?.message}
						{...register("imagesText")}
					/>
					{imagePreview.length > 0 ? (
						<div>
							<p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-ink-500">
								<ImageIcon className="h-3.5 w-3.5" />
								Preview ({Math.min(imagePreview.length, 10)} image
								{imagePreview.length === 1 ? "" : "s"})
							</p>
							<div className="flex flex-wrap gap-2">
								{imagePreview.slice(0, 10).map((url, index) => (
									<div
										key={`${url}-${index}`}
										className="relative h-16 w-24 overflow-hidden rounded-lg border border-ink-200 bg-ink-100"
									>
										<img
											src={url}
											alt=""
											className="h-full w-full object-cover"
											onError={(event) => {
												event.currentTarget.style.display = "none";
											}}
										/>
									</div>
								))}
							</div>
						</div>
					) : null}

					<div>
						<p className="mb-2 text-sm font-medium text-ink-800">
							Quick add amenities
						</p>
						<div className="flex flex-wrap gap-1.5">
							{AMENITY_OPTIONS.map((amenity) => {
								const active = currentAmenities.includes(amenity);
								return (
									<button
										key={amenity}
										type="button"
										onClick={() => toggleAmenity(amenity)}
										aria-pressed={active}
										className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition ${
											active
												? "border-brand-600 bg-brand-50 text-brand-800"
												: "border-ink-200 bg-white text-ink-600 hover:border-ink-300 hover:bg-ink-50"
										}`}
									>
										{active ? <Plus className="h-3 w-3 rotate-45" /> : <Plus className="h-3 w-3" />}
										{amenity}
									</button>
								);
							})}
						</div>
					</div>

					<Textarea
						label="Amenities (one per line or comma separated)"
						rows={4}
						placeholder={"WiFi\nMeals\nLaundry\nStudy Room"}
						hint={`${currentAmenities.length} amenities added. Up to 30 allowed.`}
						error={errors.amenitiesText?.message}
						{...register("amenitiesText")}
					/>
				</div>
			</section>

			<section className="rounded-2xl border border-ink-200 bg-white p-5 shadow-card sm:p-6">
				<h2 className="text-base font-semibold text-ink-900">House rules</h2>
				<p className="mt-1 text-xs text-ink-500">
					Optional. Add one rule per line; students see these on the hostel page.
				</p>
				<div className="mt-4">
					<Textarea
						label="Rules (one per line, up to 30)"
						rows={4}
						placeholder={"No smoking inside the building\nVisitors are not allowed after 9 PM\nKeep noise down after 10 PM"}
						error={errors.rulesText?.message}
						{...register("rulesText")}
					/>
				</div>
			</section>

			{serverError ? (
				<div
					role="alert"
					className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
				>
					{serverError}
				</div>
			) : null}

			<div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
				<Button
					type="button"
					variant="outline"
					disabled={isSubmitting}
					onClick={() => router.push("/dashboard/manager/hostels")}
				>
					Cancel
				</Button>
				<Button type="submit" loading={isSubmitting}>
					<Save className="h-4 w-4" />
					{mode === "edit" ? "Save changes" : "Create hostel"}
				</Button>
			</div>
		</form>
	);
}
