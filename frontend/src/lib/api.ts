import axios, { type AxiosError } from "axios";
import type { ApiEnvelope } from "@/types";

export const TOKEN_KEY = "nestseat_token";

export const API_BASE_URL = (
	process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1"
).replace(/\/+$/, "");

export const api = axios.create({
	baseURL: API_BASE_URL,
	headers: { "Content-Type": "application/json" },
	timeout: 20000,
});

api.interceptors.request.use((config) => {
	if (typeof window !== "undefined") {
		const token = window.localStorage.getItem(TOKEN_KEY);
		if (token) {
			config.headers.Authorization = `Bearer ${token}`;
		}
	}
	return config;
});

api.interceptors.response.use(
	(response) => response,
	(error: AxiosError) => {
		const status = error.response?.status;
		const url = error.config?.url ?? "";
		const isAuthAttempt =
			url.startsWith("/auth/login") ||
			url.startsWith("/auth/register") ||
			url.startsWith("/auth/google");

		if (status === 401 && !isAuthAttempt && typeof window !== "undefined") {
			window.dispatchEvent(new Event("nestseat:unauthorized"));
		}
		return Promise.reject(error);
	},
);

interface ApiErrorBody {
	message?: string;
	errors?: { path?: string; message?: string }[];
}

export function getErrorMessage(
	error: unknown,
	fallback = "Something went wrong. Please try again.",
): string {
	if (axios.isAxiosError(error)) {
		const data = error.response?.data as ApiErrorBody | undefined;
		const fieldMessage = data?.errors?.find((item) => item?.message)?.message;

		if (data?.message) {
			if (fieldMessage && fieldMessage !== data.message) {
				return `${data.message} ${fieldMessage}`;
			}
			return data.message;
		}

		if (error.code === "ECONNABORTED") {
			return "The request timed out. Please try again.";
		}
		if (!error.response) {
			return "Cannot reach the server. Make sure the API is running and try again.";
		}
		return fallback;
	}

	if (error instanceof Error && error.message) {
		return error.message;
	}
	return fallback;
}

export function getErrorStatus(error: unknown): number | undefined {
	if (axios.isAxiosError(error)) {
		return error.response?.status;
	}
	return undefined;
}

export function unwrap<T, M = undefined>(
	response: { data: ApiEnvelope<T, M> },
): { data: T; meta: M | undefined } {
	return { data: response.data.data, meta: response.data.meta };
}

export function isUnauthorizedError(error: unknown): boolean {
	return getErrorStatus(error) === 401;
}
