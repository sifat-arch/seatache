import bcrypt from "bcryptjs";
import type { TokenPayload } from "google-auth-library";
import httpStatus from "http-status";
import type { SignOptions } from "jsonwebtoken";
import { AuthProvider, Role } from "../../../generated/prisma/enums.js";
import { Prisma } from "../../../generated/prisma/client.js";
import config from "../../config/index.js";
import { googleClient } from "../../lib/googleAuth.js";
import { prisma } from "../../lib/prisma.js";
import { AppError } from "../../utils/AppError.js";
import { jwtUtils } from "../../utils/jwt.js";
import { publicUserSelect } from "../../utils/userSelect.js";
import type {
	IGoogleLoginPayload,
	ILoginPayload,
	IRegisterPayload,
	IRequestUser,
} from "./auth.interface.js";

type AuthUser = {
	id: string;
	email: string;
	role: Role;
};

const createAccessToken = (user: AuthUser) => {
	return jwtUtils.createToken(
		{
			id: user.id,
			email: user.email,
			role: user.role,
		},
		config.jwt_secret,
		config.jwt_expires_in as SignOptions["expiresIn"],
	);
};

const registerStudent = async (payload: IRegisterPayload) => {
	const email = payload.email.trim().toLowerCase();

	const existingUser = await prisma.user.findUnique({
		where: { email },
		select: { id: true },
	});

	if (existingUser) {
		throw new AppError(
			httpStatus.CONFLICT,
			"An account with this email already exists.",
		);
	}

	const passwordHash = await bcrypt.hash(
		payload.password,
		config.bcrypt_salt_rounds,
	);

	let user: Awaited<ReturnType<typeof createUser>>;

	try {
		user = await createUser({
			name: payload.name,
			email,
			passwordHash,
			phone: payload.phone ?? null,
			googleId: null,
			provider: AuthProvider.LOCAL,
			avatar: null,
		});
	} catch (error) {
		if (
			error instanceof Prisma.PrismaClientKnownRequestError &&
			error.code === "P2002"
		) {
			throw new AppError(
				httpStatus.CONFLICT,
				"An account with this email already exists.",
			);
		}
		throw error;
	}

	const token = createAccessToken(user);

	return {
		token,
		accessToken: token,
		user,
	};
};

const createUser = (data: {
	name: string;
	email: string;
	passwordHash: string | null;
	phone: string | null;
	googleId: string | null;
	provider: AuthProvider;
	avatar: string | null;
}) => {
	// Only these fields are ever written. Role is always STUDENT: public
	// registration cannot be used to self-promote.
	return prisma.user.create({
		data: {
			name: data.name,
			email: data.email,
			passwordHash: data.passwordHash,
			phone: data.phone,
			googleId: data.googleId,
			provider: data.provider,
			avatar: data.avatar,
			role: Role.STUDENT,
		},
		select: publicUserSelect,
	});
};

const loginUser = async (payload: ILoginPayload) => {
	const email = payload.email.trim().toLowerCase();

	const user = await prisma.user.findUnique({
		where: { email },
	});

	// Use the same generic response for an unknown email, a Google-only
	// account, and a wrong password so account existence is never revealed.
	if (!user?.passwordHash) {
		throw new AppError(httpStatus.UNAUTHORIZED, "Invalid email or password.");
	}

	const isPasswordMatched = await bcrypt.compare(
		payload.password,
		user.passwordHash,
	);

	if (!isPasswordMatched) {
		throw new AppError(httpStatus.UNAUTHORIZED, "Invalid email or password.");
	}

	if (user.isBlocked) {
		throw new AppError(
			httpStatus.FORBIDDEN,
			"Your account has been blocked. Please contact support.",
		);
	}

	const safeUser = await prisma.user.findUnique({
		where: { id: user.id },
		select: publicUserSelect,
	});

	if (!safeUser) {
		throw new AppError(httpStatus.UNAUTHORIZED, "Invalid email or password.");
	}

	const token = createAccessToken(safeUser);

	return {
		token,
		accessToken: token,
		user: safeUser,
	};
};

const googleLogin = async (payload: IGoogleLoginPayload) => {
	if (!config.google_client_id) {
		throw new AppError(
			httpStatus.SERVICE_UNAVAILABLE,
			"Google login is not configured on the server.",
		);
	}

	let googlePayload: TokenPayload | undefined;

	try {
		const ticket = await googleClient.verifyIdToken({
			idToken: payload.credential,
			audience: config.google_client_id,
		});
		googlePayload = ticket.getPayload();
	} catch {
		throw new AppError(
			httpStatus.UNAUTHORIZED,
			"Invalid or expired Google credential.",
		);
	}

	if (!googlePayload?.email || !googlePayload.sub) {
		throw new AppError(
			httpStatus.UNAUTHORIZED,
			"Invalid or expired Google credential.",
		);
	}

	if (googlePayload.email_verified === false) {
		throw new AppError(
			httpStatus.UNAUTHORIZED,
			"Google email is not verified.",
		);
	}

	const email = googlePayload.email.trim().toLowerCase();
	const googleId = googlePayload.sub;
	const displayName =
		googlePayload.name?.trim() || email.split("@")[0] || "SeatLagbe User";

	let existingUser = await prisma.user.findUnique({
		where: { email },
	});

	if (!existingUser) {
		try {
			await createUser({
				name: displayName,
				email,
				passwordHash: null,
				phone: null,
				googleId,
				provider: AuthProvider.GOOGLE,
				avatar: googlePayload.picture ?? null,
			});
		} catch (error) {
			if (
				!(
					error instanceof Prisma.PrismaClientKnownRequestError &&
					error.code === "P2002"
				)
			) {
				throw error;
			}
		}

		existingUser = await prisma.user.findUnique({
			where: { email },
		});
	}

	if (!existingUser) {
		throw new AppError(
			httpStatus.UNAUTHORIZED,
			"Unable to sign in with Google. Please try again.",
		);
	}

	if (existingUser.isBlocked) {
		throw new AppError(
			httpStatus.FORBIDDEN,
			"Your account has been blocked. Please contact support.",
		);
	}

	if (existingUser.googleId && existingUser.googleId !== googleId) {
		throw new AppError(
			httpStatus.CONFLICT,
			"This email is already linked to a different Google account.",
		);
	}

	if (
		!existingUser.googleId ||
		(!existingUser.avatar && googlePayload.picture)
	) {
		existingUser = await prisma.user.update({
			where: { id: existingUser.id },
			data: {
				googleId: existingUser.googleId ?? googleId,
				avatar: existingUser.avatar ?? googlePayload.picture ?? null,
			},
		});
	}

	const user = await prisma.user.findUnique({
		where: { id: existingUser.id },
		select: publicUserSelect,
	});

	if (!user) {
		throw new AppError(
			httpStatus.UNAUTHORIZED,
			"Unable to sign in with Google.",
		);
	}

	// One token system for both password and Google logins. A Google login
	// always keeps the user's existing role (STUDENT for new accounts).
	const token = createAccessToken(user);

	return {
		token,
		accessToken: token,
		user,
	};
};

const getMe = async (user: IRequestUser) => {
	const existingUser = await prisma.user.findUnique({
		where: { id: user.userId },
		select: publicUserSelect,
	});

	if (!existingUser) {
		throw new AppError(httpStatus.NOT_FOUND, "User not found.");
	}

	return existingUser;
};

export const AuthService = {
	registerStudent,
	loginUser,
	googleLogin,
	getMe,
};
