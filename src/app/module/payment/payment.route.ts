import { Router } from "express";
import { Role } from "../../../generated/prisma/enums";
import { auth } from "../../middleware/checkAuth";
import { validateRequest } from "../../middleware/validateRequest";
import { PaymentController } from "./payment.controller";
import { PaymentValidation } from "./payment.validation";

const router = Router();

// NOTE: POST /payments/webhook is mounted directly in app.ts before
// express.json(), because Stripe signature verification needs the raw body.
router.post(
	"/create-checkout-session",
	auth(Role.STUDENT),
	validateRequest(PaymentValidation.CreateCheckoutSessionZodSchema),
	PaymentController.createCheckoutSession,
);
router.get(
	"/my",
	auth(Role.STUDENT),
	validateRequest(PaymentValidation.PaymentListQueryZodSchema, "query"),
	PaymentController.getMyPayments,
);
router.get(
	"/manager",
	auth(Role.MANAGER),
	validateRequest(PaymentValidation.PaymentListQueryZodSchema, "query"),
	PaymentController.getManagerPayments,
);

export const PaymentRoutes = router;

// Mounted at /api/v1/admin/payments
const adminRouter = Router();

adminRouter.get(
	"/",
	auth(Role.ADMIN),
	validateRequest(PaymentValidation.PaymentListQueryZodSchema, "query"),
	PaymentController.getAdminPayments,
);

export const AdminPaymentRoutes = adminRouter;
