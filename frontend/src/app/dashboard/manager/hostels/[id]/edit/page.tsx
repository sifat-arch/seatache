"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { HostelForm } from "@/components/manager/HostelForm";
import { ApprovalBadge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { ErrorState } from "@/components/ui/ErrorState";
import { PageHeader } from "@/components/ui/PageHeader";
import { ListSkeleton } from "@/components/ui/Skeleton";
import { useFetch } from "@/hooks/useFetch";
import type { HostelManaged } from "@/types";

export default function EditHostelPage() {
	const params = useParams<{ id: string }>();
	const hostelId = params?.id;
	const { data, loading, error, refetch } = useFetch<HostelManaged[]>(
		"/hostels/my",
	);
	const hostel = data?.find((item) => item.id === hostelId) ?? null;

	return (
		<div>
			<Link
				href="/dashboard/manager/hostels"
				className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-ink-500 hover:text-brand-700"
			>
				<ArrowLeft className="h-4 w-4" />
				Back to my hostels
			</Link>

			{loading && !data ? (
				<ListSkeleton rows={2} />
			) : error && !data ? (
				<ErrorState
					title="Could not load this hostel"
					message={error}
					onRetry={() => void refetch()}
				/>
			) : !hostel ? (
				<ErrorState
					title="Hostel not found"
					message="We could not find this hostel among your listings. It may have been deleted or belongs to another manager."
					action={
						<ButtonLink href="/dashboard/manager/hostels" size="sm">
							Back to my hostels
						</ButtonLink>
					}
				/>
			) : (
				<>
					<PageHeader
						eyebrow="Manager · Edit hostel"
						title={hostel.name}
						description="Update the public details of your listing. Approval status is managed by admins."
						actions={<ApprovalBadge status={hostel.approvalStatus} />}
					/>
					<div className="max-w-3xl">
						<HostelForm mode="edit" hostel={hostel} />
					</div>
				</>
			)}
		</div>
	);
}
