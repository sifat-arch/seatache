import { Router } from "express";
import { Role } from "../../../generated/prisma/enums.js";
import { auth } from "../../middleware/checkAuth.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import { UserController } from "./user.controller.js";
import { UserValidation } from "./user.validation.js";

const router = Router();

router.patch(
	"/me",
	auth(),
	validateRequest(UserValidation.UpdateProfileZodSchema),
	UserController.updateMyProfile,
);

export const UserRoutes = router;

// Mounted at /api/v1/admin/users
const adminRouter = Router();

adminRouter.get(
	"/",
	auth(Role.ADMIN),
	validateRequest(UserValidation.AdminListUsersQueryZodSchema, "query"),
	UserController.listUsers,
);
adminRouter.patch(
	"/:id/role",
	auth(Role.ADMIN),
	validateRequest(UserValidation.ChangeRoleZodSchema),
	UserController.changeUserRole,
);
adminRouter.patch(
	"/:id/block",
	auth(Role.ADMIN),
	validateRequest(UserValidation.BlockUserZodSchema),
	UserController.setUserBlocked,
);

export const AdminUserRoutes = adminRouter;
