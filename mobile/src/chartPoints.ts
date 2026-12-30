import type { Metric, ReadingPoint } from '@/api/types';

export type ChartPoint = { time: number; value: number | null };

const GAP_FACTOR = 5;
const MIN_GAP_MS = 30_000;

/** Turn readings into chart points, with an empty point wherever the machine was silent. */
export function toChartPoints(readings: ReadingPoint[], metric: Metric): ChartPoint[] {
  const times = readings.map((reading) => Date.parse(reading.recorded_at));
  const steps = times
    .slice(1)
    .map((time, index) => time - times[index])
    .sort((a, b) => a - b);
  const usual = steps[Math.floor(steps.length / 2)] ?? 0;
  const gap = Math.max(MIN_GAP_MS, usual * GAP_FACTOR);

  return readings.flatMap((reading, index) => {
    const point = { time: times[index], value: reading[metric] };
    const silent = index > 0 && times[index] - times[index - 1] > gap;
    return silent ? [{ time: times[index - 1] + 1, value: null }, point] : [point];
  });
}
