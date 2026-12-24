"use client";

import { useEffect, useState } from "react";

export interface CountdownState {
	expired: boolean;
	label: string;
	totalMs: number;
}

function computeCountdown(deadline?: string | null): CountdownState {
	if (!deadline) {
		return { expired: true, label: "", totalMs: 0 };
	}

	const target = new Date(deadline).getTime();
	if (Number.isNaN(target)) {
		return { expired: true, label: "", totalMs: 0 };
	}

	const diff = target - Date.now();
	if (diff <= 0) {
		return { expired: true, label: "Payment window expired", totalMs: 0 };
	}

	const totalMinutes = Math.floor(diff / 60000);
	const days = Math.floor(totalMinutes / (60 * 24));
	const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
	const minutes = totalMinutes % 60;
	const seconds = Math.floor((diff % 60000) / 1000);

	let label: string;
	if (days > 0) {
		label = `${days}d ${hours}h left`;
	} else if (hours > 0) {
		label = `${hours}h ${minutes}m left`;
	} else {
		label = `${minutes}m ${seconds}s left`;
	}

	return { expired: false, label, totalMs: diff };
}

export function useCountdown(
	deadline?: string | null,
	intervalMs = 30000,
): CountdownState {
	const [state, setState] = useState<CountdownState>(() =>
		computeCountdown(deadline),
	);

	useEffect(() => {
		setState(computeCountdown(deadline));
		if (!deadline) return;
		const timer = setInterval(() => {
			setState(computeCountdown(deadline));
		}, intervalMs);
		return () => clearInterval(timer);
	}, [deadline, intervalMs]);

	return state;
}
