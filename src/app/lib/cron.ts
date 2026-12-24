import cron, { type ScheduledTask } from "node-cron";
import config from "../config/index.js";
import { expireOverdueBookings } from "../module/booking/booking.lifecycle.js";

let task: ScheduledTask | null = null;

/**
 * Optional safety-net cron: lazy expiry already runs before booking reads,
 * approvals and payment attempts, so correctness never depends on this job.
 */
export const startBookingExpiryCron = () => {
	if (task || config.is_test) return task;

	task = cron.schedule(
		"*/5 * * * *",
		async () => {
			try {
				const expired = await expireOverdueBookings();
				if (expired > 0) {
					console.log(
						`[cron] Expired ${expired} overdue booking(s) and released their seats.`,
					);
				}
			} catch (error) {
				console.error("[cron] Failed to expire overdue bookings", error);
			}
		},
		{ timezone: "UTC" },
	);

	return task;
};

export const stopBookingExpiryCron = () => {
	if (task) {
		task.stop();
		task = null;
	}
};
