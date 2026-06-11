"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCurrency, monthName } from "@/lib/domain/format";
import type { MesResumo } from "@/lib/data/metrics";

export function LucroChart({ data }: { data: MesResumo[] }) {
  const chartData = data.map((m) => ({ mes: monthName(m.mes).slice(0, 3), lucro: m.lucro }));

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
          <XAxis dataKey="mes" tick={{ fontSize: 12, fill: "#64748B" }} axisLine={false} tickLine={false} />
          <YAxis
            tick={{ fontSize: 11, fill: "#64748B" }}
            axisLine={false}
            tickLine={false}
            width={48}
            tickFormatter={(v) => `${v / 1000 >= 1 ? `${(v / 1000).toFixed(0)}k` : v}`}
          />
          <Tooltip
            formatter={(value) => [formatCurrency(Number(value)), "Lucro"]}
            contentStyle={{ borderRadius: 8, border: "1px solid #E2E8F0", fontSize: 13 }}
          />
          <Bar dataKey="lucro" fill="#1A56DB" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
