"use client";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";

export interface TrendPoint {
  label: string;
  value: number;
  secondary?: number;
}

export function TrendAreaChart({
  data,
  primaryLabel = "Complaints",
  secondaryLabel = "Resolved",
  color = "#2563EB",
  secondaryColor = "#F97316",
}: {
  data: TrendPoint[];
  primaryLabel?: string;
  secondaryLabel?: string;
  color?: string;
  secondaryColor?: string;
}) {
  if (!data || data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-[#CBD5E1] text-sm text-[#64748B]">
        No trend data recorded yet.
      </div>
    );
  }

  const hasSecondary = data.some((d) => typeof d.secondary === "number");

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
          <defs>
            <linearGradient id="rxPrimaryFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={color} stopOpacity={0.22} />
              <stop offset="95%" stopColor={color} stopOpacity={0.0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#64748B" }} />
          <YAxis tick={{ fontSize: 12, fill: "#64748B" }} allowDecimals={false} />
          <Tooltip
            contentStyle={{
              borderRadius: "12px",
              border: "1px solid #E2E8F0",
              fontSize: "12px",
            }}
          />
          <Area
            type="monotone"
            dataKey="value"
            name={primaryLabel}
            stroke={color}
            strokeWidth={2.5}
            fill="url(#rxPrimaryFill)"
          />
          {hasSecondary && (
            <Area
              type="monotone"
              dataKey="secondary"
              name={secondaryLabel}
              stroke={secondaryColor}
              strokeWidth={2}
              fillOpacity={0}
            />
          )}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ComparisonBarChart({
  data,
  valueLabel = "Count",
  barColor = "#2563EB",
}: {
  data: TrendPoint[];
  valueLabel?: string;
  barColor?: string;
}) {
  if (!data || data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-[#CBD5E1] text-sm text-[#64748B]">
        No comparison data available.
      </div>
    );
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#64748B" }} />
          <YAxis tick={{ fontSize: 12, fill: "#64748B" }} allowDecimals={false} />
          <Tooltip
            contentStyle={{
              borderRadius: "12px",
              border: "1px solid #E2E8F0",
              fontSize: "12px",
            }}
          />
          <Bar dataKey="value" name={valueLabel} fill={barColor} radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
