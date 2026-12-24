import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import app from "../src/app";
import { googleClient } from "../src/app/lib/googleAuth";
import { Role } from "../src/generated/prisma/enums";
import { createUser, login, prisma, resetDb } from "./helpers";

describe("Auth, profile and admin user management", () => {
	beforeEach(async () => {
		await resetDb();
	});

	it("registers a STUDENT, logs in and restores the session via /auth/me", async () => {
		const email = "new.student@example.com";

		const registerResponse = await request(app)
			.post("/api/v1/auth/register")
			.send({
				name: "New Student",
				email,
				password: "Secret123",
				phone: "+8801712345678",
			});

		expect(registerResponse.status).toBe(201);
		expect(registerResponse.body.success).toBe(true);
		expect(registerResponse.body.message).toMatch(/registered/i);
		expect(registerResponse.body.data.token).toBeTruthy();
		expect(registerResponse.body.data.accessToken).toBe(
			registerResponse.body.data.token,
		);
		expect(registerResponse.body.data.user).toMatchObject({
			name: "New Student",
			email,
			role: Role.STUDENT,
			phone: "+8801712345678",
		});
		expect(registerResponse.body.data.user.passwordHash).toBeUndefined();

		const meResponse = await request(app)
			.get("/api/v1/auth/me")
			.set("Authorization", `Bearer ${registerResponse.body.data.token}`);

		expect(meResponse.status).toBe(200);
		expect(meResponse.body.data.email).toBe(email);
		expect(meResponse.body.data.role).toBe(Role.STUDENT);
		expect(meResponse.body.data.passwordHash).toBeUndefined();

		const loginResponse = await request(app)
			.post("/api/v1/auth/login")
			.send({ email, password: "Secret123" });

		expect(loginResponse.status).toBe(200);
		expect(loginResponse.body.data.token).toBeTruthy();
		expect(loginResponse.body.data.user.email).toBe(email);
	});

	it("rejects duplicate email, invalid input and wrong credentials with the right status", async () => {
		await createUser({ email: "existing@example.com", name: "Existing" });

		const duplicate = await request(app).post("/api/v1/auth/register").send({
			name: "Another User",
			email: "EXISTING@example.com",
			password: "Secret123",
		});
		expect(duplicate.status).toBe(409);
		expect(duplicate.body).toMatchObject({ success: false, statusCode: 409 });

		const privilegeEscalation = await request(app)
			.post("/api/v1/auth/register")
			.send({
				name: "Sneaky User",
				email: "sneaky@example.com",
				password: "Secret123",
				role: Role.ADMIN,
			});
		expect(privilegeEscalation.status).toBe(400);
		expect(privilegeEscalation.body.success).toBe(false);
		expect(Array.isArray(privilegeEscalation.body.errors)).toBe(true);

		const shortPassword = await request(app)
			.post("/api/v1/auth/register")
			.send({
				name: "Short Pass",
				email: "short@example.com",
				password: "123",
			});
		expect(shortPassword.status).toBe(400);
		expect(shortPassword.body.errors[0].path).toBe("password");

		const invalidEmail = await request(app).post("/api/v1/auth/register").send({
			name: "Bad Email",
			email: "not-an-email",
			password: "Secret123",
		});
		expect(invalidEmail.status).toBe(400);

		const wrongPassword = await request(app)
			.post("/api/v1/auth/login")
			.send({ email: "existing@example.com", password: "WrongPass123" });
		expect(wrongPassword.status).toBe(401);
		expect(wrongPassword.body.message).toBe("Invalid email or password.");

		const unknownEmail = await request(app)
			.post("/api/v1/auth/login")
			.send({ email: "nobody@example.com", password: "WrongPass123" });
		expect(unknownEmail.status).toBe(401);
		expect(unknownEmail.body.message).toBe(wrongPassword.body.message);

		const unauthenticatedMe = await request(app).get("/api/v1/auth/me");
		expect(unauthenticatedMe.status).toBe(401);

		const badToken = await request(app)
			.get("/api/v1/auth/me")
			.set("Authorization", "Bearer not-a-real-token");
		expect(badToken.status).toBe(401);
	});

	it("logs in and creates accounts through Google while keeping the STUDENT role", async () => {
		const verifySpy = vi
			.spyOn(googleClient, "verifyIdToken")
			.mockResolvedValue({
				getPayload: () => ({
					email: "google.student@example.com",
					email_verified: true,
					sub: "google-sub-123",
					name: "Google Student",
					picture: "https://example.com/avatar.png",
				}),
			} as never);

		const firstLogin = await request(app).post("/api/v1/auth/google").send({
			credential: "fake-google-id-token",
		});

		expect(firstLogin.status).toBe(200);
		expect(verifySpy).toHaveBeenCalledWith(
			expect.objectContaining({ idToken: "fake-google-id-token" }),
		);
		expect(firstLogin.body.data.token).toBeTruthy();
		expect(firstLogin.body.data.user).toMatchObject({
			email: "google.student@example.com",
			role: Role.STUDENT,
			provider: "GOOGLE",
		});
		expect(firstLogin.body.data.user.passwordHash).toBeUndefined();

		const secondLogin = await request(app).post("/api/v1/auth/google").send({
			credential: "fake-google-id-token",
		});

		expect(secondLogin.status).toBe(200);
		expect(secondLogin.body.data.user.id).toBe(firstLogin.body.data.user.id);

		const userCount = await prisma.user.count({
			where: { email: "google.student@example.com" },
		});
		expect(userCount).toBe(1);

		verifySpy.mockRejectedValueOnce(new Error("bad token"));
		const invalidCredential = await request(app)
			.post("/api/v1/auth/google")
			.send({ credential: "invalid-token" });
		expect(invalidCredential.status).toBe(401);
	});

	it("updates only whitelisted profile fields and requires authentication", async () => {
		await createUser({
			email: "profile@example.com",
			name: "Profile User",
			role: Role.STUDENT,
		});
		const session = await login("profile@example.com");

		const update = await request(app)
			.patch("/api/v1/users/me")
			.set(session.auth)
			.send({
				name: "Updated Name",
				phone: "+8801999999999",
				university: "BRAC University",
				avatar: "https://example.com/avatar.jpg",
			});

		expect(update.status).toBe(200);
		expect(update.body.data).toMatchObject({
			name: "Updated Name",
			phone: "+8801999999999",
			university: "BRAC University",
			avatar: "https://example.com/avatar.jpg",
			email: "profile@example.com",
			role: Role.STUDENT,
		});

		const forbiddenFields = await request(app)
			.patch("/api/v1/users/me")
			.set(session.auth)
			.send({ email: "hacked@example.com" });
		expect(forbiddenFields.status).toBe(400);

		const emptyUpdate = await request(app)
			.patch("/api/v1/users/me")
			.set(session.auth)
			.send({});
		expect(emptyUpdate.status).toBe(400);

		const unauthenticated = await request(app)
			.patch("/api/v1/users/me")
			.send({ name: "No Auth" });
		expect(unauthenticated.status).toBe(401);

		const meAfter = await request(app).get("/api/v1/auth/me").set(session.auth);
		expect(meAfter.body.data.name).toBe("Updated Name");
	});

	it("lets an admin list/search users, change roles immediately and block/unblock accounts", async () => {
		const admin = await createUser({
			email: "admin@example.com",
			name: "Admin User",
			role: Role.ADMIN,
		});
		const student = await createUser({
			email: "student@example.com",
			name: "Student User",
			role: Role.STUDENT,
		});
		await createUser({
			email: "other.manager@example.com",
			name: "Other Manager",
			role: Role.MANAGER,
		});

		const adminSession = await login("admin@example.com");
		const studentSession = await login("student@example.com");

		const forbiddenList = await request(app)
			.get("/api/v1/admin/users")
			.set(studentSession.auth);
		expect(forbiddenList.status).toBe(403);

		const list = await request(app)
			.get("/api/v1/admin/users?search=student&role=STUDENT&page=1&limit=10")
			.set(adminSession.auth);
		expect(list.status).toBe(200);
		expect(list.body.data).toHaveLength(1);
		expect(list.body.data[0].email).toBe("student@example.com");
		expect(list.body.meta).toMatchObject({
			page: 1,
			limit: 10,
			total: 1,
			totalPages: 1,
		});

		const invalidRole = await request(app)
			.patch(`/api/v1/admin/users/${student.id}/role`)
			.set(adminSession.auth)
			.send({ role: "SUPERADMIN" });
		expect(invalidRole.status).toBe(400);

		const selfRole = await request(app)
			.patch(`/api/v1/admin/users/${admin.id}/role`)
			.set(adminSession.auth)
			.send({ role: Role.MANAGER });
		expect(selfRole.status).toBe(400);

		const selfBlock = await request(app)
			.patch(`/api/v1/admin/users/${admin.id}/block`)
			.set(adminSession.auth)
			.send({ isBlocked: true });
		expect(selfBlock.status).toBe(400);

		// Promote the student. The existing token must pick up the new role
		// from the database on the very next request.
		const promote = await request(app)
			.patch(`/api/v1/admin/users/${student.id}/role`)
			.set(adminSession.auth)
			.send({ role: Role.MANAGER });
		expect(promote.status).toBe(200);
		expect(promote.body.data.role).toBe(Role.MANAGER);

		const nowManager = await request(app)
			.get("/api/v1/bookings/manager")
			.set(studentSession.auth);
		expect(nowManager.status).toBe(200);

		const noLongerStudent = await request(app)
			.get("/api/v1/stats/student")
			.set(studentSession.auth);
		expect(noLongerStudent.status).toBe(403);

		// Block the user: existing token and fresh login are both rejected.
		const block = await request(app)
			.patch(`/api/v1/admin/users/${student.id}/block`)
			.set(adminSession.auth)
			.send({ isBlocked: true });
		expect(block.status).toBe(200);
		expect(block.body.data.isBlocked).toBe(true);

		const blockedMe = await request(app)
			.get("/api/v1/auth/me")
			.set(studentSession.auth);
		expect(blockedMe.status).toBe(403);
		expect(blockedMe.body.message).toMatch(/blocked/i);

		const blockedLogin = await request(app)
			.post("/api/v1/auth/login")
			.send({ email: "student@example.com", password: "Password@123" });
		expect(blockedLogin.status).toBe(403);

		// Toggle unblock without a body, then the same old token works again.
		const unblock = await request(app)
			.patch(`/api/v1/admin/users/${student.id}/block`)
			.set(adminSession.auth)
			.send({});
		expect(unblock.status).toBe(200);
		expect(unblock.body.data.isBlocked).toBe(false);

		const unblockedMe = await request(app)
			.get("/api/v1/auth/me")
			.set(studentSession.auth);
		expect(unblockedMe.status).toBe(200);
		expect(unblockedMe.body.data.role).toBe(Role.MANAGER);
	});
});
