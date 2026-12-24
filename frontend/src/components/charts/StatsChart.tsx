"use client";

import {
	Bar,
	CartesianGrid,
	ComposedChart,
	Legend,
	Line,
	ResponsiveContainer,
	Tooltip,
	XAxis,
	YAxis,
} from "recharts";
import { formatCurrency } from "@/lib/format";
import type { ChartPoint } from "@/types";

export function StatsChart({ data }: { data: ChartPoint[] }) {
	if (!data || data.length === 0) {
		return (
			<div className="flex h-[280px] items-center justify-center text-sm text-ink-400">
				No chart data available yet.
			</div>
		);
	}

	return (
		<div className="h-[280px] w-full">
			<ResponsiveContainer width="100%" height="100%">
				<ComposedChart
					data={data}
					margin={{ top: 8, right: 4, left: -14, bottom: 0 }}
				>
					<CartesianGrid
						strokeDasharray="3 3"
						stroke="#e5e8ee"
						vertical={false}
					/>
					<XAxis
						dataKey="label"
						tick={{ fontSize: 11, fill: "#65728e" }}
						axisLine={false}
						tickLine={false}
					/>
					<YAxis
						yAxisId="earnings"
						tick={{ fontSize: 11, fill: "#65728e" }}
						axisLine={false}
						tickLine={false}
						tickFormatter={(value: number) => `$${value}`}
					/>
					<YAxis
						yAxisId="bookings"
						orientation="right"
						allowDecimals={false}
						tick={{ fontSize: 11, fill: "#65728e" }}
						axisLine={false}
						tickLine={false}
					/>
					<Tooltip
						contentStyle={{
							borderRadius: 12,
							border: "1px solid #d5d9e2",
							boxShadow: "0 8px 24px -12px rgba(15,23,32,.25)",
							fontSize: 12,
						}}
						formatter={(value, name) => {
							const numeric = Number(value ?? 0);
							if (name === "Earnings") {
								return [formatCurrency(numeric), name];
							}
							return [numeric, name];
						}}
					/>
					<Legend
						wrapperStyle={{ fontSize: 12, color: "#505a75" }}
						iconType="circle"
						iconSize={8}
					/>
					<Bar
						yAxisId="earnings"
						dataKey="earnings"
						name="Earnings"
						fill="#168364"
						radius={[6, 6, 0, 0]}
						maxBarSize={36}
					/>
					<Line
						yAxisId="bookings"
						type="monotone"
						dataKey="bookings"
						name="Bookings"
						stroke="#f59e0b"
						strokeWidth={2.5}
						dot={{ r: 3, fill: "#f59e0b" }}
						activeDot={{ r: 5 }}
					/>
				</ComposedChart>
			</ResponsiveContainer>
		</div>
	);
}
