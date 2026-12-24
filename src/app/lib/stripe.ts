import Stripe from "stripe";
import config from "../config/index.js";

// A syntactically valid placeholder keeps the module importable when Stripe is
// not configured; the service refuses to create sessions until a real key is
// present in the environment.
export const stripe = new Stripe(
	config.stripe_secret_key || "sk_test_placeholder_not_configured",
	{
		typescript: true,
	},
);
