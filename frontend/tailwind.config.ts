import type { Config } from "tailwindcss";

const config: Config = {
	content: [
		"./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
		"./src/components/**/*.{js,ts,jsx,tsx,mdx}",
		"./src/app/**/*.{js,ts,jsx,tsx,mdx}",
	],
	theme: {
		extend: {
			colors: {
				brand: {
					50: "#eefbf6",
					100: "#d6f5e8",
					200: "#b0ead4",
					300: "#7bd8b7",
					400: "#45be95",
					500: "#22a37b",
					600: "#168364",
					700: "#126852",
					800: "#115343",
					900: "#0f4438",
					950: "#07261f",
				},
				ink: {
					50: "#f6f7f9",
					100: "#eceef2",
					200: "#d5d9e2",
					300: "#b1b9c9",
					400: "#8692aa",
					500: "#65728e",
					600: "#505a75",
					700: "#424a5f",
					800: "#393f51",
					900: "#1b2030",
					950: "#0f1320",
				},
			},
			boxShadow: {
				card: "0 1px 2px rgba(15, 23, 32, 0.04), 0 8px 24px -12px rgba(15, 23, 32, 0.14)",
				"card-hover":
					"0 2px 4px rgba(15, 23, 32, 0.05), 0 18px 36px -16px rgba(15, 23, 32, 0.22)",
			},
			borderRadius: {
				"2xl": "1.125rem",
			},
			keyframes: {
				"fade-in": {
					from: { opacity: "0", transform: "translateY(4px)" },
					to: { opacity: "1", transform: "translateY(0)" },
				},
				"scale-in": {
					from: { opacity: "0", transform: "scale(0.97)" },
					to: { opacity: "1", transform: "scale(1)" },
				},
				shimmer: {
					"100%": { transform: "translateX(100%)" },
				},
			},
			animation: {
				"fade-in": "fade-in 0.25s ease-out both",
				"scale-in": "scale-in 0.18s ease-out both",
			},
		},
	},
	plugins: [],
};

export default config;
