import type { RoomType } from "../../../generated/prisma/enums.js";

export interface ICreateRoomPayload {
	roomNumber: string;
	floor: number;
	type: RoomType;
	capacity: number;
	monthlyRent: number;
	attachedBath?: boolean;
	balcony?: boolean;
	description?: string | null;
}

export interface IUpdateRoomPayload {
	roomNumber?: string;
	floor?: number;
	type?: RoomType;
	monthlyRent?: number;
	attachedBath?: boolean;
	balcony?: boolean;
	description?: string | null;
}
