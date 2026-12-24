import { Router } from "express";
import { Role } from "../../../generated/prisma/enums.js";
import { auth } from "../../middleware/checkAuth.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import { BookingController } from "./booking.controller.js";
import { BookingValidation } from "./booking.validation.js";

const router = Router();

// Static paths must be registered before "/:id".
router.post(
	"/",
	auth(Role.STUDENT),
	validateRequest(BookingValidation.CreateBookingZodSchema),
	BookingController.createBooking,
);
router.get(
	"/my",
	auth(Role.STUDENT),
	validateRequest(BookingValidation.BookingListQueryZodSchema, "query"),
	BookingController.getMyBookings,
);
router.get(
	"/manager",
	auth(Role.MANAGER),
	validateRequest(BookingValidation.BookingListQueryZodSchema, "query"),
	BookingController.getManagerBookings,
);
router.get(
	"/:id",
	auth(Role.STUDENT, Role.MANAGER, Role.ADMIN),
	BookingController.getBookingById,
);
router.patch(
	"/:id/cancel",
	auth(Role.STUDENT),
	BookingController.cancelBooking,
);
router.patch(
	"/:id/approve",
	auth(Role.MANAGER, Role.ADMIN),
	BookingController.approveBooking,
);
router.patch(
	"/:id/reject",
	auth(Role.MANAGER, Role.ADMIN),
	validateRequest(BookingValidation.RejectBookingZodSchema),
	BookingController.rejectBooking,
);
router.patch(
	"/:id/complete",
	auth(Role.MANAGER, Role.ADMIN),
	BookingController.completeBooking,
);
router.patch(
	"/:id",
	auth(Role.STUDENT),
	validateRequest(BookingValidation.UpdateBookingZodSchema),
	BookingController.updateBooking,
);

export const BookingRoutes = router;

// Mounted at /api/v1/admin/bookings
const adminRouter = Router();

adminRouter.get(
	"/",
	auth(Role.ADMIN),
	validateRequest(BookingValidation.BookingListQueryZodSchema, "query"),
	BookingController.getAdminBookings,
);

export const AdminBookingRoutes = adminRouter;
