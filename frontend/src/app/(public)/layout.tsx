import type { ReactNode } from "react";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";

export default function PublicLayout({ children }: { children: ReactNode }) {
	return (
		<div className="flex min-h-screen flex-col bg-ink-50">
			<Navbar />
			<main className="flex-1">{children}</main>
			<Footer />
		</div>
	);
}
