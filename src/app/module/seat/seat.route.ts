import { Router } from "express";
import { Role } from "../../../generated/prisma/enums";
import { auth } from "../../middleware/checkAuth";
import { validateRequest } from "../../middleware/validateRequest";
import { SeatController } from "./seat.controller";
import { SeatValidation } from "./seat.validation";

const router = Router();

router.patch(
	"/:id",
	auth(Role.MANAGER, Role.ADMIN),
	validateRequest(SeatValidation.UpdateSeatZodSchema),
	SeatController.updateSeat,
);

export const SeatRoutes = router;
