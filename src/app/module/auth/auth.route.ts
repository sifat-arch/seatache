import { Router } from "express";
import { auth } from "../../middleware/checkAuth";
import { authRateLimiter } from "../../middleware/rateLimit";
import { validateRequest } from "../../middleware/validateRequest";
import { AuthController } from "./auth.controller";
import { AuthValidation } from "./auth.validation";

const router = Router();

router.post(
	"/register",
	authRateLimiter,
	validateRequest(AuthValidation.RegisterZodSchema),
	AuthController.register,
);
router.post(
	"/login",
	authRateLimiter,
	validateRequest(AuthValidation.LoginZodSchema),
	AuthController.login,
);
router.post(
	"/google",
	authRateLimiter,
	validateRequest(AuthValidation.GoogleLoginZodSchema),
	AuthController.googleLogin,
);
router.get("/me", auth(), AuthController.getMe);

export const AuthRoutes = router;
