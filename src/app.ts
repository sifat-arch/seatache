import cors from "cors";
import cookieParser from "cookie-parser";
import express from "express";
import helmet from "helmet";
import httpStatus from "http-status";
import config from "./app/config/index.js";
import { globalErrorHandler } from "./app/middleware/globalErrorHandler.js";
import { notFound } from "./app/middleware/notFound.js";
import { AuthRoutes } from "./app/module/auth/auth.route.js";
import {
	AdminBookingRoutes,
	BookingRoutes,
} from "./app/module/booking/booking.route.js";
import {
	AdminHostelRoutes,
	HostelRoutes,
} from "./app/module/hostel/hostel.route.js";
import { PaymentController } from "./app/module/payment/payment.controller.js";
import {
	AdminPaymentRoutes,
	PaymentRoutes,
} from "./app/module/payment/payment.route.js";
import { ReviewRoutes } from "./app/module/review/review.route.js";
import { RoomRoutes } from "./app/module/room/room.route.js";
import { SeatRoutes } from "./app/module/seat/seat.route.js";
import { StatsRoutes } from "./app/module/stats/stats.route.js";
import { AdminUserRoutes, UserRoutes } from "./app/module/user/user.route.js";

const app = express();

app.disable("x-powered-by");

if (config.is_production) {
	// Render/Railway terminate TLS at a single reverse proxy.
	app.set("trust proxy", 1);
}

app.use(helmet());

const allowedOrigins = new Set<string>([config.client_url]);

if (!config.is_production) {
	for (const origin of [
		"http://localhost:3000",
		"http://localhost:3001",
		"http://127.0.0.1:3000",
		"http://127.0.0.1:3001",
	]) {
		allowedOrigins.add(origin);
	}
}

app.use(
	cors({
		origin(origin, callback) {
			// Requests without an Origin header (Postman, server-to-server,
			// Stripe webhooks) are not browser CORS requests.
			if (!origin || allowedOrigins.has(origin)) {
				callback(null, true);
				return;
			}
			callback(null, false);
		},
		credentials: true,
		methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
		allowedHeaders: ["Content-Type", "Authorization"],
	}),
);

app.use(cookieParser());

// Stripe verifies signatures over the exact raw request bytes, so this route
// must be registered before express.json() consumes the stream.
app.post(
	"/api/v1/payments/webhook",
	express.raw({ type: "application/json", limit: "1mb" }),
	PaymentController.webhook,
);

app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true, limit: "2mb" }));

app.get("/", (_req, res) => {
	res.status(httpStatus.OK).json({
		success: true,
		statusCode: httpStatus.OK,
		message: "SeatLagbe API is running.",
		data: {
			name: "SeatLagbe Hostel Seat Booking API",
			version: "1.0.0",
			baseUrl: "/api/v1",
		},
	});
});

app.get("/api/v1/health", (_req, res) => {
	res.status(httpStatus.OK).json({
		success: true,
		statusCode: httpStatus.OK,
		message: "SeatLagbe API is healthy.",
		data: {
			environment: config.node_env,
			timestamp: new Date().toISOString(),
		},
	});
});

app.use("/api/v1/auth", AuthRoutes);
app.use("/api/v1/users", UserRoutes);
app.use("/api/v1/hostels", HostelRoutes);
app.use("/api/v1/rooms", RoomRoutes);
app.use("/api/v1/seats", SeatRoutes);
app.use("/api/v1/bookings", BookingRoutes);
app.use("/api/v1/payments", PaymentRoutes);
app.use("/api/v1/stats", StatsRoutes);
app.use("/api/v1/reviews", ReviewRoutes);

app.use("/api/v1/admin/users", AdminUserRoutes);
app.use("/api/v1/admin/hostels", AdminHostelRoutes);
app.use("/api/v1/admin/bookings", AdminBookingRoutes);
app.use("/api/v1/admin/payments", AdminPaymentRoutes);

app.use(notFound);
app.use(globalErrorHandler);

export default app;
