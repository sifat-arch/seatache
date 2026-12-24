"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Mail, Phone, UserRound } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import {
	AuthDivider,
	GoogleAuthButton,
} from "@/components/auth/GoogleAuthButton";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useAuth } from "@/context/AuthContext";
import { getErrorMessage } from "@/lib/api";
import { getDashboardPath } from "@/lib/constants";
import { registerSchema, type RegisterFormValues } from "@/lib/validations";
import type { User } from "@/types";

function safeRedirect(value: string | null): string | null {
	if (!value) return null;
	if (!value.startsWith("/") || value.startsWith("//")) return null;
	if (value.startsWith("/login") || value.startsWith("/register")) return null;
	return value;
}

export function RegisterForm() {
	const router = useRouter();
	const searchParams = useSearchParams();
	const { user, loading, register: registerUser, loginWithGoogle } = useAuth();
	const redirectParam = safeRedirect(searchParams.get("redirect"));

	const [showPassword, setShowPassword] = useState(false);
	const [serverError, setServerError] = useState<string | null>(null);
	const [googleLoading, setGoogleLoading] = useState(false);

	const {
		register,
		handleSubmit,
		formState: { errors, isSubmitting },
	} = useForm<RegisterFormValues>({
		resolver: zodResolver(registerSchema),
		defaultValues: { name: "", email: "", password: "", phone: "" },
	});

	useEffect(() => {
		if (!loading && user) {
			router.replace(redirectParam ?? getDashboardPath(user.role));
		}
	}, [user, loading, redirectParam, router]);

	const destinationFor = (nextUser: User) =>
		redirectParam ?? getDashboardPath(nextUser.role);

	const onSubmit = async (values: RegisterFormValues) => {
		setServerError(null);
		try {
			const nextUser = await registerUser(values);
			toast.success(`Welcome to SeatLagbe, ${nextUser.name.split(" ")[0]}!`);
			router.replace(destinationFor(nextUser));
		} catch (error) {
			const message = getErrorMessage(error, "Could not create your account.");
			setServerError(message);
			toast.error(message);
		}
	};

	const handleGoogleCredential = async (credential: string) => {
		setServerError(null);
		setGoogleLoading(true);
		try {
			const nextUser = await loginWithGoogle(credential);
			toast.success(`Welcome to SeatLagbe, ${nextUser.name.split(" ")[0]}!`);
			router.replace(destinationFor(nextUser));
		} catch (error) {
			const message = getErrorMessage(error, "Google sign-up failed.");
			setServerError(message);
			toast.error(message);
		} finally {
			setGoogleLoading(false);
		}
	};

	const loginHref = redirectParam
		? `/login?redirect=${encodeURIComponent(redirectParam)}`
		: "/login";

	return (
		<div>
			<h2 className="text-2xl font-bold tracking-tight text-ink-900">
				Create your account
			</h2>
			<p className="mt-1.5 text-sm text-ink-500">
				Sign up as a student to apply for hostel seats in minutes.
			</p>

			<form
				onSubmit={handleSubmit(onSubmit)}
				className="mt-6 space-y-4"
				noValidate
			>
				<Input
					label="Full name"
					type="text"
					autoComplete="name"
					placeholder="e.g. Ayesha Rahman"
					required
					error={errors.name?.message}
					endAdornment={<UserRound className="h-4 w-4 text-ink-400" />}
					{...register("name")}
				/>
				<Input
					label="Email address"
					type="email"
					autoComplete="email"
					placeholder="you@example.com"
					required
					error={errors.email?.message}
					endAdornment={<Mail className="h-4 w-4 text-ink-400" />}
					{...register("email")}
				/>
				<Input
					label="Phone number (optional)"
					type="tel"
					autoComplete="tel"
					placeholder="+880 1XXXXXXXXX"
					error={errors.phone?.message}
					endAdornment={<Phone className="h-4 w-4 text-ink-400" />}
					{...register("phone")}
				/>
				<Input
					label="Password"
					type={showPassword ? "text" : "password"}
					autoComplete="new-password"
					placeholder="At least 6 characters"
					required
					hint="Use 6–72 characters."
					error={errors.password?.message}
					endAdornment={
						<button
							type="button"
							onClick={() => setShowPassword((value) => !value)}
							className="rounded-lg p-1.5 text-ink-400 transition hover:text-ink-700"
							aria-label={showPassword ? "Hide password" : "Show password"}
						>
							{showPassword ? (
								<EyeOff className="h-4 w-4" />
							) : (
								<Eye className="h-4 w-4" />
							)}
						</button>
					}
					{...register("password")}
				/>

				{serverError ? (
					<div
						role="alert"
						className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
					>
						{serverError}
					</div>
				) : null}

				<Button
					type="submit"
					className="w-full"
					size="lg"
					loading={isSubmitting}
				>
					Create student account
				</Button>
				<p className="text-center text-xs leading-relaxed text-ink-400">
					Hostel owners: sign up here, then ask an admin to upgrade your account
					to a Hostel Manager.
				</p>
			</form>

			<AuthDivider />

			<GoogleAuthButton
				label="Sign up with Google"
				loading={googleLoading}
				disabled={isSubmitting}
				onCredential={(credential) => void handleGoogleCredential(credential)}
				onError={(message) => {
					setServerError(message);
					toast.error(message);
				}}
			/>

			<p className="mt-6 text-center text-sm text-ink-500">
				Already have an account?{" "}
				<Link
					href={loginHref}
					className="font-semibold text-brand-700 hover:text-brand-800"
				>
					Log in
				</Link>
			</p>
		</div>
	);
}
