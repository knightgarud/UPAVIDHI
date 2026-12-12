
"use client";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";

import type { WeeklyData } from "@/lib/types/dashboard";

interface WeeklyChartProps {
  data: WeeklyData[];
}

export default function WeeklyChart({
  data,
}: WeeklyChartProps) {
  return (
    <div className="panel">
      <div className="panel-heading">
        <div>
          <div className="panel-title">
            Weekly Overview
          </div>

          <div className="panel-subtitle">
            Your sleep activity over the last seven days
          </div>
        </div>

        <div className="chart-legend">
          <span>
            <i
              className="legend-dot"
              style={{ background: "#9285ff" }}
            />
            Sleep (hours)
          </span>
        </div>
      </div>

      <div className="chart-container">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={data}
            margin={{
              top: 5,
              right: 5,
              left: -20,
              bottom: 0,
            }}
          >
            <defs>
              <linearGradient
                id="sleepGradient"
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop
                  offset="0%"
                  stopColor="#9285ff"
                  stopOpacity={0.35}
                />

                <stop
                  offset="95%"
                  stopColor="#9285ff"
                  stopOpacity={0}
                />
              </linearGradient>
            </defs>

            <CartesianGrid
              strokeDasharray="3 3"
              stroke="var(--chart-grid)"
              vertical={false}
            />

            <XAxis
              dataKey="day"
              tick={{
                fill: "var(--muted)",
                fontSize: 11,
              }}
              axisLine={false}
              tickLine={false}
            />

            <YAxis
              domain={[0, 10]}
              tick={{
                fill: "var(--muted)",
                fontSize: 10,
              }}
              axisLine={false}
              tickLine={false}
            />

            <Tooltip
              contentStyle={{
                background: "var(--surface)",
                border: "1px solid var(--border)",
                borderRadius: 10,
                color: "var(--foreground)",
                fontSize: 12,
              }}
              formatter={(value) => [
                `${value} hours`,
                "Sleep",
              ]}
            />

            <Area
              type="monotone"
              dataKey="sleepHours"
              stroke="#9285ff"
              strokeWidth={3}
              fill="url(#sleepGradient)"
              activeDot={{ r: 5 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
