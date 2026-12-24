import { Router } from "express";
import { Role } from "../../../generated/prisma/enums.js";
import { auth } from "../../middleware/checkAuth.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import { RoomController } from "../room/room.controller.js";
import { RoomValidation } from "../room/room.validation.js";
import { HostelController } from "./hostel.controller.js";
import { HostelValidation } from "./hostel.validation.js";

const router = Router();

// Static paths must be registered before "/:id".
router.get(
	"/",
	validateRequest(HostelValidation.HostelListQueryZodSchema, "query"),
	HostelController.listHostels,
);
router.get("/featured", HostelController.getFeaturedHostels);
router.get(
	"/my",
	auth(Role.MANAGER, Role.ADMIN),
	HostelController.getMyHostels,
);
router.post(
	"/",
	auth(Role.MANAGER, Role.ADMIN),
	validateRequest(HostelValidation.CreateHostelZodSchema),
	HostelController.createHostel,
);
router.post(
	"/:hostelId/rooms",
	auth(Role.MANAGER, Role.ADMIN),
	validateRequest(RoomValidation.CreateRoomZodSchema),
	RoomController.createRoom,
);
router.get("/:id", HostelController.getHostelDetails);
router.patch(
	"/:id",
	auth(Role.MANAGER, Role.ADMIN),
	validateRequest(HostelValidation.UpdateHostelZodSchema),
	HostelController.updateHostel,
);
router.delete(
	"/:id",
	auth(Role.MANAGER, Role.ADMIN),
	HostelController.deleteHostel,
);

export const HostelRoutes = router;

// Mounted at /api/v1/admin/hostels
const adminRouter = Router();

adminRouter.get(
	"/",
	auth(Role.ADMIN),
	validateRequest(HostelValidation.AdminHostelListQueryZodSchema, "query"),
	HostelController.adminListHostels,
);
adminRouter.patch(
	"/:id/approve",
	auth(Role.ADMIN),
	validateRequest(HostelValidation.AdminUpdateHostelZodSchema),
	HostelController.adminUpdateHostel,
);

export const AdminHostelRoutes = adminRouter;
