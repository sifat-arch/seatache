import { Router } from "express";
import { Role } from "../../../generated/prisma/enums";
import { auth } from "../../middleware/checkAuth";
import { validateRequest } from "../../middleware/validateRequest";
import { RoomController } from "./room.controller";
import { RoomValidation } from "./room.validation";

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
