export interface ICreateReviewPayload {
	hostelId: string;
	rating: number;
	comment: string;
}

export interface IUpdateReviewPayload {
	rating?: number;
	comment?: string;
}
