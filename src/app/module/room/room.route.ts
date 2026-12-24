import { Router } from "express";
import { Role } from "../../../generated/prisma/enums.js";
import { auth } from "../../middleware/checkAuth.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import { RoomController } from "./room.controller.js";
import { RoomValidation } from "./room.validation.js";

const router = Router();

router.patch(
	"/:id",
	auth(Role.MANAGER, Role.ADMIN),
	validateRequest(RoomValidation.UpdateRoomZodSchema),
	RoomController.updateRoom,
);
router.delete(
	"/:id",
	auth(Role.MANAGER, Role.ADMIN),
	RoomController.deleteRoom,
);

export const RoomRoutes = router;
