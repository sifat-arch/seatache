"use client";

import {
	createContext,
	type ReactNode,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useState,
} from "react";
import { api, TOKEN_KEY } from "@/lib/api";
import type { LoginFormValues, RegisterFormValues } from "@/lib/validations";
import type { ApiEnvelope, AuthResult, User } from "@/types";

interface AuthContextValue {
	user: User | null;
	token: string | null;
	loading: boolean;
	isAuthenticated: boolean;
	login: (values: LoginFormValues) => Promise<User>;
	register: (values: RegisterFormValues) => Promise<User>;
	loginWithGoogle: (credential: string) => Promise<User>;
	logout: () => void;
	refreshUser: () => Promise<User | null>;
	updateUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
	const [user, setUser] = useState<User | null>(null);
	const [token, setToken] = useState<string | null>(null);
	const [loading, setLoading] = useState(true);

	const applyAuth = useCallback((result: AuthResult) => {
		const nextToken = result.token || result.accessToken;
		window.localStorage.setItem(TOKEN_KEY, nextToken);
		setToken(nextToken);
		setUser(result.user);
	}, []);

	useEffect(() => {
		let active = true;

		const restoreSession = async () => {
			const storedToken = window.localStorage.getItem(TOKEN_KEY);
			if (!storedToken) {
				if (active) setLoading(false);
				return;
			}

			setToken(storedToken);
			try {
				const response = await api.get<ApiEnvelope<User>>("/auth/me");
				if (active) setUser(response.data.data);
			} catch {
				window.localStorage.removeItem(TOKEN_KEY);
				if (active) {
					setToken(null);
					setUser(null);
				}
			} finally {
				if (active) setLoading(false);
			}
		};

		void restoreSession();

		const handleUnauthorized = () => {
			window.localStorage.removeItem(TOKEN_KEY);
			setToken(null);
			setUser(null);
		};

		window.addEventListener("nestseat:unauthorized", handleUnauthorized);
		return () => {
			active = false;
			window.removeEventListener("nestseat:unauthorized", handleUnauthorized);
		};
	}, []);

	const login = useCallback(
		async (values: LoginFormValues) => {
			const response = await api.post<ApiEnvelope<AuthResult>>(
				"/auth/login",
				values,
			);
			applyAuth(response.data.data);
			return response.data.data.user;
		},
		[applyAuth],
	);

	const register = useCallback(
		async (values: RegisterFormValues) => {
			const payload = {
				name: values.name.trim(),
				email: values.email.trim().toLowerCase(),
				password: values.password,
				phone: values.phone?.trim() || undefined,
			};
			const response = await api.post<ApiEnvelope<AuthResult>>(
				"/auth/register",
				payload,
			);
			applyAuth(response.data.data);
			return response.data.data.user;
		},
		[applyAuth],
	);

	const loginWithGoogle = useCallback(
		async (credential: string) => {
			const response = await api.post<ApiEnvelope<AuthResult>>(
				"/auth/google",
				{ credential },
			);
			applyAuth(response.data.data);
			return response.data.data.user;
		},
		[applyAuth],
	);

	const logout = useCallback(() => {
		window.localStorage.removeItem(TOKEN_KEY);
		setToken(null);
		setUser(null);
	}, []);

	const refreshUser = useCallback(async () => {
		try {
			const response = await api.get<ApiEnvelope<User>>("/auth/me");
			setUser(response.data.data);
			return response.data.data;
		} catch {
			return null;
		}
	}, []);

	const updateUser = useCallback((nextUser: User) => {
		setUser(nextUser);
	}, []);

	const value = useMemo<AuthContextValue>(
		() => ({
			user,
			token,
			loading,
			isAuthenticated: Boolean(user),
			login,
			register,
			loginWithGoogle,
			logout,
			refreshUser,
			updateUser,
		}),
		[
			user,
			token,
			loading,
			login,
			register,
			loginWithGoogle,
			logout,
			refreshUser,
			updateUser,
		],
	);

	return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
	const context = useContext(AuthContext);
	if (!context) {
		throw new Error("useAuth must be used inside an AuthProvider");
	}
	return context;
}
