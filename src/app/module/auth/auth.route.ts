import { Router } from "express";
import { auth } from "../../middleware/checkAuth.js";
import { authRateLimiter } from "../../middleware/rateLimit.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import { AuthController } from "./auth.controller.js";
import { AuthValidation } from "./auth.validation.js";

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
