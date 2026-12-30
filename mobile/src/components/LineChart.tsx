import { DashPathEffect, Line as SkiaLine, useFont, vec } from '@shopify/react-native-skia';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { CartesianChart, Line } from 'victory-native';

import { formatTime } from '@/format';
import { colors, statusStyles } from '@/theme';

export type ChartPoint = { time: number; value: number };

export type LineChartProps = {
  points: ChartPoint[];
  warning: number;
  critical: number;
};

export function LineChart({ points, warning, critical }: LineChartProps) {
  const font = useFont(Inter_500Medium, 11);
  const values = points.map((point) => point.value);
  // Always show the warning limit, so the distance to it is visible.
  const domain: [number, number] = [Math.min(...values) * 0.9, Math.max(...values, warning) * 1.05];

  return (
    <CartesianChart
      data={points}
      xKey="time"
      yKeys={['value']}
      domain={{ y: domain }}
      xAxis={{
        font,
        tickCount: 4,
        labelColor: colors.muted,
        lineWidth: 0,
        formatXLabel: (time) => formatTime(time),
      }}
      yAxis={[{ font, tickCount: 4, labelColor: colors.muted, lineColor: colors.border }]}
      frame={{ lineWidth: 0 }}
    >
      {({ points: drawn, yScale, chartBounds }) => (
        <>
          {(['warning', 'critical'] as const).map((level) => {
            const limit = level === 'warning' ? warning : critical;
            if (limit > domain[1]) return null;
            const y = yScale(limit);
            return (
              <SkiaLine
                key={level}
                p1={vec(chartBounds.left, y)}
                p2={vec(chartBounds.right, y)}
                color={statusStyles[level].color}
                strokeWidth={1.5}
              >
                <DashPathEffect intervals={[6, 4]} />
              </SkiaLine>
            );
          })}
          <Line points={drawn.value} color={colors.primary} strokeWidth={2} />
        </>
      )}
    </CartesianChart>
  );
}
