import { Router } from "express";
import { Role } from "../../../generated/prisma/enums.js";
import { auth } from "../../middleware/checkAuth.js";
import { StatsController } from "./stats.controller.js";

const router = Router();

router.get("/student", auth(Role.STUDENT), StatsController.getStudentStats);
router.get("/manager", auth(Role.MANAGER), StatsController.getManagerStats);
router.get("/admin", auth(Role.ADMIN), StatsController.getAdminStats);
router.get("/me", auth(), StatsController.getMyStats);

export const StatsRoutes = router;
