import type { Metric } from '@/api/types';

export const metrics: Record<
  Metric,
  { label: string; unit: string; digits: number; warning: number; critical: number }
> = {
  // Demo limits. They match the alert rules on the server.
  temperature: { label: 'Temperature', unit: '°C', digits: 1, warning: 75, critical: 90 },
  pressure: { label: 'Pressure', unit: 'bar', digits: 1, warning: 8, critical: 10 },
  vibration: { label: 'Vibration', unit: 'mm/s', digits: 1, warning: 4.5, critical: 7 },
};

export const metricNames = Object.keys(metrics) as Metric[];

export function formatValue(metric: Metric, value: number) {
  return `${value.toFixed(metrics[metric].digits)} ${metrics[metric].unit}`;
}

export function formatTime(time: string | number) {
  return new Date(time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function formatDateTime(time: string | number) {
  const date = new Date(time);
  if (date.toDateString() === new Date().toDateString()) return `today at ${formatTime(time)}`;
  const day = date.toLocaleDateString([], { day: 'numeric', month: 'short' });
  return `${day} at ${formatTime(time)}`;
}
