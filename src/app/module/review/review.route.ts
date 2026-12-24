import { Router } from "express";
import { Role } from "../../../generated/prisma/enums.js";
import { auth } from "../../middleware/checkAuth.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import { ReviewController } from "./review.controller.js";
import { ReviewValidation } from "./review.validation.js";

const router = Router();

router.post(
	"/",
	auth(Role.STUDENT),
	validateRequest(ReviewValidation.CreateReviewZodSchema),
	ReviewController.createReview,
);
router.patch(
	"/:id",
	auth(Role.STUDENT),
	validateRequest(ReviewValidation.UpdateReviewZodSchema),
	ReviewController.updateReview,
);
router.delete("/:id", auth(Role.STUDENT), ReviewController.deleteReview);

export const ReviewRoutes = router;
