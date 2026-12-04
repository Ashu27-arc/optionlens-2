'use client';

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { PayoffCurvePoint } from '../types';

interface PayoffChartProps {
  data: PayoffCurvePoint[];
  spotPrice: number;
}

export function PayoffChart({ data, spotPrice }: PayoffChartProps) {
  return (
    <div className="h-80 w-full rounded-xl border border-slate-800 bg-slate-900/60 p-4">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={data}
          margin={{ top: 10, right: 20, left: 10, bottom: 10 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
          <XAxis
            dataKey="spot"
            stroke="#94a3b8"
            tick={{ fontSize: 12 }}
            tickFormatter={(v) => `${v}`}
          />
          <YAxis
            stroke="#94a3b8"
            tick={{ fontSize: 12 }}
            tickFormatter={(v) => `₹${v}`}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#0f172a',
              borderColor: '#334155',
              borderRadius: '0.5rem',
              color: '#f8fafc',
            }}
            formatter={(value: unknown, name: unknown) => [
              `₹${Number(value).toLocaleString('en-IN')}`,
              String(name),
            ]}
            labelFormatter={(label) => `Spot: ${label}`}
          />
          <Legend />
          <ReferenceLine y={0} stroke="#475569" strokeDasharray="4 4" />
          <ReferenceLine
            x={spotPrice}
            stroke="#38bdf8"
            strokeDasharray="3 3"
            label={{ value: 'Spot', fill: '#38bdf8', fontSize: 11 }}
          />
          <Line
            type="monotone"
            dataKey="expiryPnl"
            name="Expiry Payoff"
            stroke="#10b981"
            strokeWidth={2.5}
            dot={false}
          />
          <Line
            type="monotone"
            dataKey="todayPnl"
            name="Today's Theoretical P&L"
            stroke="#f59e0b"
            strokeWidth={2}
            strokeDasharray="5 5"
            dot={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
