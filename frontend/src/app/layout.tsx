import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Providers } from "@/components/providers";
import "./globals.css";

export const metadata: Metadata = {
	title: {
		default: "SeatLagbe — Find and book your hostel seat",
		template: "%s | SeatLagbe",
	},
	description:
		"Browse verified student hostels, apply for a specific seat, get approved by the hostel manager, and pay securely online. No double bookings.",
	applicationName: "SeatLagbe",
};

export const viewport: Viewport = {
	width: "device-width",
	initialScale: 1,
	themeColor: "#0f4438",
};

export default function RootLayout({ children }: { children: ReactNode }) {
	return (
		<html lang="en">
			<body>
				<Providers>{children}</Providers>
			</body>
		</html>
	);
}
