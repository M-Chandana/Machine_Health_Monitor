import type { Range } from '@/api/types';

import { Segments } from './Segments';

const options: { value: Range; label: string }[] = [
  { value: '15m', label: '15 min' },
  { value: '1h', label: '1 hour' },
  { value: '24h', label: '24 hours' },
];

export function RangePicker(props: { value: Range; onChange: (range: Range) => void }) {
  return <Segments options={options} {...props} />;
}
