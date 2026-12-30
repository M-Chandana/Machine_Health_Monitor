import type { Limits, Metric } from '@/api/types';

export type LimitTexts = Record<Metric, { warning: string; critical: string }>;

const names: Metric[] = ['temperature', 'pressure', 'vibration'];

export const toTexts = (limits: Limits) =>
  Object.fromEntries(
    names.map((name) => [
      name,
      { warning: String(limits[name].warning), critical: String(limits[name].critical) },
    ]),
  ) as LimitTexts;

/** Accept a decimal comma, because many phone keyboards only offer that. */
const toNumber = (text: string) => Number(text.trim().replace(',', '.') || NaN);

export function parseLimits(texts: LimitTexts): Limits | string {
  const limits = {} as Limits;
  for (const name of names) {
    const warning = toNumber(texts[name].warning);
    const critical = toNumber(texts[name].critical);
    if (!(warning > 0) || !(critical > 0)) return `Enter ${name} limits above zero.`;
    if (warning >= critical) return `The ${name} warning limit must be below the critical limit.`;
    limits[name] = { warning, critical };
  }
  return limits;
}
