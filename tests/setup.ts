import { afterAll } from "vitest";

// These must be set before any src/app module is imported.
process.env.NODE_ENV = "test";
process.env.DATABASE_URL =
	process.env.TEST_DATABASE_URL ??
	"postgresql://postgres:postgres@localhost:5432/nestseat_test?schema=public";
process.env.JWT_SECRET =
	process.env.TEST_JWT_SECRET ??
	"test_jwt_secret_for_nestseat_integration_tests_1234567890";
process.env.JWT_EXPIRES_IN = "7d";
process.env.BCRYPT_SALT_ROUNDS = "4";
process.env.GOOGLE_CLIENT_ID =
	"test-google-client-id.apps.googleusercontent.com";
process.env.STRIPE_SECRET_KEY = "sk_test_integration_placeholder";
process.env.STRIPE_WEBHOOK_SECRET = "whsec_test_secret_for_integration";
process.env.CLIENT_URL = "http://localhost:3000";

afterAll(async () => {
	const { prisma } = await import("../src/app/lib/prisma");
	await prisma.$disconnect();
});
