import dotenv from "dotenv";
import path from "path";
import { z } from "zod";

dotenv.config({ path: path.join(process.cwd(), ".env") });

const envSchema = z.object({
	NODE_ENV: z
		.enum(["development", "test", "production"])
		.default("development"),
	PORT: z.coerce.number().int().min(1).max(65535).default(5000),
	DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
	JWT_SECRET: z
		.string()
		.min(16, "JWT_SECRET must be at least 16 characters long"),
	JWT_EXPIRES_IN: z.string().min(1).default("7d"),
	BCRYPT_SALT_ROUNDS: z.coerce.number().int().min(4).max(15).default(10),
	GOOGLE_CLIENT_ID: z.string().default(""),
	STRIPE_SECRET_KEY: z.string().default(""),
	STRIPE_WEBHOOK_SECRET: z.string().default(""),
	CLIENT_URL: z
		.string()
		.url("CLIENT_URL must be a valid URL")
		.default("http://localhost:3000")
		.transform((value) => value.replace(/\/+$/, "")),
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
	const details = parsedEnv.error.issues
		.map((issue) => `- ${issue.path.join(".") || "env"}: ${issue.message}`)
		.join("\n");
	throw new Error(`Invalid environment configuration:\n${details}`);
}

const env = parsedEnv.data;

export default {
	node_env: env.NODE_ENV,
	is_production: env.NODE_ENV === "production",
	is_test: env.NODE_ENV === "test",
	port: env.PORT,
	database_url: env.DATABASE_URL,
	jwt_secret: env.JWT_SECRET,
	jwt_expires_in: env.JWT_EXPIRES_IN,
	bcrypt_salt_rounds: env.BCRYPT_SALT_ROUNDS,
	google_client_id: env.GOOGLE_CLIENT_ID,
	stripe_secret_key: env.STRIPE_SECRET_KEY,
	stripe_webhook_secret: env.STRIPE_WEBHOOK_SECRET,
	client_url: env.CLIENT_URL,
};
