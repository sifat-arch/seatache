import jwt, { type JwtPayload, type SignOptions } from "jsonwebtoken";

type TokenResult =
	| { success: true; data: JwtPayload | string }
	| { success: false; error: string };

const createToken = (
	payload: JwtPayload,
	secret: string,
	expiresIn: SignOptions["expiresIn"],
) => {
	return jwt.sign(payload, secret, {
		expiresIn,
	} as SignOptions);
};

const verifyToken = (token: string, secret: string): TokenResult => {
	try {
		const verifiedToken = jwt.verify(token, secret);
		return {
			success: true,
			data: verifiedToken,
		};
	} catch (error) {
		return {
			success: false,
			error: error instanceof Error ? error.message : "Invalid token",
		};
	}
};

export const jwtUtils = {
	createToken,
	verifyToken,
};
