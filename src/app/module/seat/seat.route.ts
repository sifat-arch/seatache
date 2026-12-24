import { Router } from "express";
import { Role } from "../../../generated/prisma/enums.js";
import { auth } from "../../middleware/checkAuth.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import { SeatController } from "./seat.controller.js";
import { SeatValidation } from "./seat.validation.js";

const router = Router();

router.patch(
	"/:id",
	auth(Role.MANAGER, Role.ADMIN),
	validateRequest(SeatValidation.UpdateSeatZodSchema),
	SeatController.updateSeat,
);

export const SeatRoutes = router;
