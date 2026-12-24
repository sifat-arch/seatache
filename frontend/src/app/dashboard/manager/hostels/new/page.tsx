"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { HostelForm } from "@/components/manager/HostelForm";
import { PageHeader } from "@/components/ui/PageHeader";

export default function NewHostelPage() {
	return (
		<div>
			<Link
				href="/dashboard/manager/hostels"
				className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-ink-500 hover:text-brand-700"
			>
				<ArrowLeft className="h-4 w-4" />
				Back to my hostels
			</Link>
			<PageHeader
				eyebrow="Manager"
				title="Add a new hostel"
				description="Fill in the hostel details. You can add rooms and seats right after creating the listing."
			/>
			<div className="max-w-3xl">
				<HostelForm mode="create" />
			</div>
		</div>
	);
}
