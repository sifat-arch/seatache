"use client";

import { type Dispatch, type SetStateAction, useCallback, useEffect, useRef, useState } from "react";
import { api, getErrorMessage } from "@/lib/api";
import type { ApiEnvelope, PaginationMeta } from "@/types";

export interface UseFetchResult<T, M> {
	data: T | null;
	meta: M | null;
	loading: boolean;
	error: string | null;
	refetch: () => Promise<T | null>;
	setData: Dispatch<SetStateAction<T | null>>;
}

export function useFetch<T, M = PaginationMeta>(
	url: string | null,
	options?: { enabled?: boolean },
): UseFetchResult<T, M> {
	const enabled = options?.enabled ?? true;
	const shouldFetch = Boolean(url) && enabled;

	const [data, setData] = useState<T | null>(null);
	const [meta, setMeta] = useState<M | null>(null);
	const [loading, setLoading] = useState<boolean>(shouldFetch);
	const [error, setError] = useState<string | null>(null);
	const requestIdRef = useRef(0);

	const refetch = useCallback(async (): Promise<T | null> => {
		if (!url || !enabled) {
			setLoading(false);
			return null;
		}

		const requestId = ++requestIdRef.current;
		setLoading(true);
		setError(null);

		try {
			const response = await api.get<ApiEnvelope<T, M>>(url);
			if (requestId === requestIdRef.current) {
				setData(response.data.data);
				setMeta((response.data.meta ?? null) as M | null);
			}
			return response.data.data;
		} catch (err) {
			if (requestId === requestIdRef.current) {
				setError(getErrorMessage(err));
			}
			return null;
		} finally {
			if (requestId === requestIdRef.current) {
				setLoading(false);
			}
		}
	}, [url, enabled]);

	useEffect(() => {
		void refetch();
		return () => {
			requestIdRef.current += 1;
		};
	}, [refetch]);

	return { data, meta, loading, error, refetch, setData };
}
