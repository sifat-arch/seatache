import type {
	ApprovalStatus,
	GenderType,
} from "../../../generated/prisma/enums.js";

export type HostelSort = "newest" | "price_asc" | "price_desc" | "name";

export interface ICreateHostelPayload {
	name: string;
	description: string;
	address: string;
	city: string;
	area: string;
	genderType: GenderType;
	admissionFee: number;
	images: string[];
	amenities: string[];
	rules: string[];
}

export interface IUpdateHostelPayload {
	name?: string;
	description?: string;
	address?: string;
	city?: string;
	area?: string;
	genderType?: GenderType;
	admissionFee?: number;
	images?: string[];
	amenities?: string[];
	rules?: string[];
}

export interface IHostelListQuery {
	search?: string;
	city?: string;
	genderType?: GenderType;
	minPrice?: number;
	maxPrice?: number;
	amenities?: string[];
	sort: HostelSort;
	page: number;
	limit: number;
}

export interface IAdminHostelListQuery {
	search?: string;
	approvalStatus?: ApprovalStatus;
	isActive?: boolean;
	page: number;
	limit: number;
}

export interface IAdminUpdateHostelPayload {
	approvalStatus?: ApprovalStatus;
	isFeatured?: boolean;
	isActive?: boolean;
}
