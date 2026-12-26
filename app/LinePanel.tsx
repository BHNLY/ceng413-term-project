'use client';

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatClock, formatDay, formatDayClock, formatNumber, formatShortClock } from '@/lib/format';
import type { Reading, SensorField } from '@/lib/reading';

export type Series = { field: SensorField; name: string; color: string };
export type Point = Reading & { time: number };

type Props = { points: Point[]; series: Series[]; unit: string; height: number; fromZero?: boolean };

const DAY_MS = 24 * 60 * 60 * 1000;

// Ortak zaman eksenli bir çizgi grafik. Her seri ayrı bir çizgidir.
export default function LinePanel({ points, series, unit, height, fromZero }: Props) {
  // Bir günden uzun aralıklarda eksende tarih de gösterilir.
  const isLong = points[points.length - 1].time - points[0].time > DAY_MS;

  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={points} syncId="sensor" margin={{ top: 8, right: 24, bottom: 4, left: 0 }}>
        <CartesianGrid stroke="#e4e7eb" vertical={false} />
        <XAxis
          dataKey="time"
          type="number"
          scale="time"
          domain={['dataMin', 'dataMax']}
          tickFormatter={isLong ? formatDayClock : formatShortClock}
          minTickGap={50}
          tick={{ fontSize: 16, fill: '#595959' }}
          stroke="#b8bfc7"
        />
        <YAxis
          width={56}
          // 1 birimlik pay, küçük dalgalanmaların abartılı görünmesini önler.
          domain={fromZero ? [0, 'auto'] : [(min: number) => Math.floor(min - 1), (max: number) => Math.ceil(max + 1)]}
          tickFormatter={(value: number) => value.toLocaleString('tr-TR', { maximumFractionDigits: 1 })}
          tick={{ fontSize: 16, fill: '#595959' }}
          stroke="#b8bfc7"
        />
        <Tooltip
          labelFormatter={(time) => `${formatDay(Number(time))} ${formatClock(Number(time))}`}
          formatter={(value, name) => [`${formatNumber(value == null ? null : Number(value))} ${unit}`, name]}
          itemStyle={{ color: '#191919' }}
          contentStyle={{ borderRadius: 8, fontSize: 16 }}
        />
        {series.map(({ field, name, color }) => (
          <Line
            key={field}
            dataKey={field}
            name={name}
            stroke={color}
            strokeWidth={2}
            dot={points.length === 1}
            isAnimationActive={false}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}
