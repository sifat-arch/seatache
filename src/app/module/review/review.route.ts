import { Router } from "express";
import { Role } from "../../../generated/prisma/enums";
import { auth } from "../../middleware/checkAuth";
import { validateRequest } from "../../middleware/validateRequest";
import { ReviewController } from "./review.controller";
import { ReviewValidation } from "./review.validation";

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
