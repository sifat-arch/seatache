"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "@/context/AuthContext";

/**
 * Protects student-only pages outside the dashboard layout (payment return pages).
 * - While the session is being restored, `allowed` is false so callers show a loader.
 * - Unauthenticated visitors are sent to /login?redirect=<intendedPath>.
 * - Signed-in non-students are sent to /unauthorized.
 */
export function useStudentGuard(intendedPath: string) {
	const { user, loading } = useAuth();
	const router = useRouter();

	useEffect(() => {
		if (loading) return;
		if (!user) {
			router.replace(`/login?redirect=${encodeURIComponent(intendedPath)}`);
		} else if (user.role !== "STUDENT") {
			router.replace("/unauthorized");
		}
	}, [loading, user, router, intendedPath]);

	const allowed = !loading && user?.role === "STUDENT";
	return { allowed, checking: !allowed };
}
