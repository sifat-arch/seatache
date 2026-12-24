"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Lock, Mail, Sparkles } from "lucide-react";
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
import { loginSchema, type LoginFormValues } from "@/lib/validations";
import type { User } from "@/types";

const DEMO_ACCOUNTS = [
	{
		label: "Student",
		email: "student@nestseat.com",
		password: "Student@123",
	},
	{
		label: "Manager",
		email: "manager@nestseat.com",
		password: "Manager@123",
	},
	{
		label: "Admin",
		email: "admin@nestseat.com",
		password: "Admin@123",
	},
];

function safeRedirect(value: string | null): string | null {
	if (!value) return null;
	if (!value.startsWith("/") || value.startsWith("//")) return null;
	if (value.startsWith("/login") || value.startsWith("/register")) return null;
	return value;
}

export function LoginForm() {
	const router = useRouter();
	const searchParams = useSearchParams();
	const { user, loading, login, loginWithGoogle } = useAuth();
	const redirectParam = safeRedirect(searchParams.get("redirect"));

	const [showPassword, setShowPassword] = useState(false);
	const [serverError, setServerError] = useState<string | null>(null);
	const [googleLoading, setGoogleLoading] = useState(false);

	const {
		register,
		handleSubmit,
		setValue,
		formState: { errors, isSubmitting },
	} = useForm<LoginFormValues>({
		resolver: zodResolver(loginSchema),
		defaultValues: { email: "", password: "" },
	});

	const destinationFor = (nextUser: User) =>
		redirectParam ?? getDashboardPath(nextUser.role);

	useEffect(() => {
		if (!loading && user) {
			router.replace(redirectParam ?? getDashboardPath(user.role));
		}
	}, [user, loading, redirectParam, router]);

	const onSubmit = async (values: LoginFormValues) => {
		setServerError(null);
		try {
			const nextUser = await login(values);
			toast.success(`Welcome back, ${nextUser.name.split(" ")[0]}!`);
			router.replace(destinationFor(nextUser));
		} catch (error) {
			const message = getErrorMessage(error, "Invalid email or password.");
			setServerError(message);
			toast.error(message);
		}
	};

	const handleGoogleCredential = async (credential: string) => {
		setServerError(null);
		setGoogleLoading(true);
		try {
			const nextUser = await loginWithGoogle(credential);
			toast.success(`Welcome, ${nextUser.name.split(" ")[0]}!`);
			router.replace(destinationFor(nextUser));
		} catch (error) {
			const message = getErrorMessage(error, "Google sign-in failed.");
			setServerError(message);
			toast.error(message);
		} finally {
			setGoogleLoading(false);
		}
	};

	const fillDemo = (account: (typeof DEMO_ACCOUNTS)[number]) => {
		setValue("email", account.email, { shouldValidate: true });
		setValue("password", account.password, { shouldValidate: true });
		setServerError(null);
	};

	const registerHref = redirectParam
		? `/register?redirect=${encodeURIComponent(redirectParam)}`
		: "/register";

	return (
		<div>
			<h2 className="text-2xl font-bold tracking-tight text-ink-900">
				Welcome back
			</h2>
			<p className="mt-1.5 text-sm text-ink-500">
				Log in to manage your applications, bookings and payments.
			</p>

			{redirectParam ? (
				<p className="mt-4 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2.5 text-xs text-sky-800">
					Log in to continue to the page you were trying to open.
				</p>
			) : null}

			<form
				onSubmit={handleSubmit(onSubmit)}
				className="mt-6 space-y-4"
				noValidate
			>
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
					label="Password"
					type={showPassword ? "text" : "password"}
					autoComplete="current-password"
					placeholder="Enter your password"
					required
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
					<Lock className="h-4 w-4" />
					Log in
				</Button>
			</form>

			<AuthDivider />

			<GoogleAuthButton
				loading={googleLoading}
				disabled={isSubmitting}
				onCredential={(credential) => void handleGoogleCredential(credential)}
				onError={(message) => {
					setServerError(message);
					toast.error(message);
				}}
			/>

			<div className="mt-6 rounded-2xl border border-ink-200 bg-ink-50/70 p-4">
				<p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-ink-500">
					<Sparkles className="h-3.5 w-3.5 text-amber-500" />
					Demo accounts — click to fill
				</p>
				<div className="mt-2.5 grid grid-cols-3 gap-2">
					{DEMO_ACCOUNTS.map((account) => (
						<button
							key={account.label}
							type="button"
							onClick={() => fillDemo(account)}
							className="rounded-xl border border-ink-200 bg-white px-2 py-2 text-center text-xs font-semibold text-ink-700 shadow-sm transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-800"
							title={`${account.email} / ${account.password}`}
						>
							{account.label}
						</button>
					))}
				</div>
				<p className="mt-2 text-[11px] leading-relaxed text-ink-400">
					Click a role to fill its seeded demo credentials, then press Log in.
				</p>
			</div>

			<p className="mt-6 text-center text-sm text-ink-500">
				New to SeatLagbe?{" "}
				<Link
					href={registerHref}
					className="font-semibold text-brand-700 hover:text-brand-800"
				>
					Create an account
				</Link>
			</p>
		</div>
	);
}
