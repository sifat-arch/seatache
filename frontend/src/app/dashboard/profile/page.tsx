"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Mail, Save, ShieldCheck, UserRound } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { RoleBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { PageHeader } from "@/components/ui/PageHeader";
import { useAuth } from "@/context/AuthContext";
import { api, getErrorMessage } from "@/lib/api";
import { getInitials } from "@/lib/format";
import { profileSchema, type ProfileFormValues } from "@/lib/validations";
import type { ApiEnvelope, User } from "@/types";

export default function ProfilePage() {
	const { user, updateUser } = useAuth();
	const [serverError, setServerError] = useState<string | null>(null);
	const [avatarPreview, setAvatarPreview] = useState("");

	const {
		register,
		handleSubmit,
		reset,
		watch,
		formState: { errors, isSubmitting, isDirty },
	} = useForm<ProfileFormValues>({
		resolver: zodResolver(profileSchema),
		defaultValues: {
			name: "",
			phone: "",
			university: "",
			avatar: "",
		},
	});

	useEffect(() => {
		if (user) {
			const values = {
				name: user.name ?? "",
				phone: user.phone ?? "",
				university: user.university ?? "",
				avatar: user.avatar ?? "",
			};
			reset(values);
			setAvatarPreview(values.avatar);
		}
	}, [user, reset]);

	const avatarValue = watch("avatar");

	const onSubmit = async (values: ProfileFormValues) => {
		setServerError(null);
		try {
			const payload = {
				name: values.name.trim(),
				phone: values.phone.trim() || null,
				university: values.university.trim() || null,
				avatar: values.avatar.trim() || null,
			};
			const response = await api.patch<ApiEnvelope<User>>("/users/me", payload);
			updateUser(response.data.data);
			toast.success("Profile updated successfully.");
			reset({
				name: response.data.data.name ?? "",
				phone: response.data.data.phone ?? "",
				university: response.data.data.university ?? "",
				avatar: response.data.data.avatar ?? "",
			});
		} catch (error) {
			const message = getErrorMessage(error, "Could not update your profile.");
			setServerError(message);
			toast.error(message);
		}
	};

	if (!user) return null;

	const previewSrc = avatarPreview || avatarValue || "";

	return (
		<div>
			<PageHeader
				eyebrow="Account"
				title="My profile"
				description="Update your personal details. Your email and role are managed by SeatLagbe and cannot be changed here."
			/>

			<div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
				<aside className="rounded-2xl border border-ink-200 bg-white p-6 shadow-card">
					<div className="flex flex-col items-center text-center">
						<span className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full bg-brand-100 text-2xl font-bold text-brand-800 ring-4 ring-brand-50">
							{previewSrc ? (
								<img
									src={previewSrc}
									alt={user.name}
									className="h-full w-full object-cover"
									onError={() => setAvatarPreview("")}
								/>
							) : (
								getInitials(user.name)
							)}
						</span>
						<h2 className="mt-4 text-lg font-semibold text-ink-900">
							{user.name}
						</h2>
						<p className="mt-0.5 text-sm text-ink-500">{user.email}</p>
						<div className="mt-3">
							<RoleBadge role={user.role} />
						</div>
					</div>

					<div className="mt-6 space-y-3 border-t border-ink-100 pt-5 text-sm">
						<div className="flex items-center justify-between gap-3">
							<span className="text-ink-500">Sign-in method</span>
							<span className="font-medium text-ink-800">
								{user.provider === "GOOGLE" ? "Google" : "Email & password"}
							</span>
						</div>
						<div className="flex items-center justify-between gap-3">
							<span className="text-ink-500">Member since</span>
							<span className="font-medium text-ink-800">
								{new Date(user.createdAt).toLocaleDateString("en-US", {
									month: "short",
									year: "numeric",
								})}
							</span>
						</div>
						<div className="flex items-center gap-2 rounded-xl bg-brand-50 px-3 py-2.5 text-xs text-brand-800">
							<ShieldCheck className="h-4 w-4 shrink-0" />
							Your details are only shared with hostels you apply to.
						</div>
					</div>
				</aside>

				<section className="rounded-2xl border border-ink-200 bg-white p-5 shadow-card sm:p-6">
					<h2 className="text-base font-semibold text-ink-900">
						Personal information
					</h2>
					<p className="mt-1 text-sm text-ink-500">
						Fields marked with <span className="text-rose-500">*</span> are
						required.
					</p>

					<form
						onSubmit={handleSubmit(onSubmit)}
						className="mt-5 space-y-4"
						noValidate
					>
						<div className="grid gap-4 sm:grid-cols-2">
							<Input
								label="Full name"
								required
								placeholder="Your full name"
								error={errors.name?.message}
								endAdornment={<UserRound className="h-4 w-4 text-ink-400" />}
								{...register("name")}
							/>
							<Input
								label="Email address"
								type="email"
								value={user.email}
								disabled
								readOnly
								hint="Email cannot be changed."
								endAdornment={<Mail className="h-4 w-4 text-ink-300" />}
							/>
							<Input
								label="Phone number"
								type="tel"
								placeholder="+880 1XXXXXXXXX"
								error={errors.phone?.message}
								{...register("phone")}
							/>
							<Input
								label="University / College"
								placeholder="e.g. University of Dhaka"
								error={errors.university?.message}
								{...register("university")}
							/>
						</div>

						<Input
							label="Avatar image URL"
							type="url"
							placeholder="https://example.com/your-photo.jpg"
							hint="Paste a direct http(s) link to your photo. Leave empty to use your initials."
							error={errors.avatar?.message}
							{...register("avatar", {
								onChange: (event) => setAvatarPreview(event.target.value),
							})}
						/>

						<div className="grid gap-4 sm:grid-cols-2">
							<div>
								<label
									htmlFor="profile-role"
									className="block text-sm font-medium text-ink-800"
								>
									Account role
								</label>
								<div className="mt-1.5">
									<RoleBadge role={user.role} />
								</div>
								<p className="mt-1.5 text-xs text-ink-500">
									Role cannot be changed from your profile. Contact an admin if
									you need a different role.
								</p>
							</div>
						</div>

						{serverError ? (
							<div
								role="alert"
								className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
							>
								{serverError}
							</div>
						) : null}

						<div className="flex flex-col-reverse gap-2 border-t border-ink-100 pt-5 sm:flex-row sm:items-center sm:justify-end">
							<Button
								type="button"
								variant="outline"
								disabled={isSubmitting || !isDirty}
								onClick={() => {
									reset({
										name: user.name ?? "",
										phone: user.phone ?? "",
										university: user.university ?? "",
										avatar: user.avatar ?? "",
									});
									setAvatarPreview(user.avatar ?? "");
									setServerError(null);
								}}
							>
								Reset
							</Button>
							<Button
								type="submit"
								loading={isSubmitting}
								disabled={!isDirty}
							>
								<Save className="h-4 w-4" />
								Save changes
							</Button>
						</div>
					</form>
				</section>
			</div>
		</div>
	);
}
