import type { Machine, MachineStatus } from '@/api/types';

const URGENCY: Record<MachineStatus, number> = { critical: 0, warning: 1, no_data: 2, normal: 3 };

/** Put the machines that need attention first. */
export function sortByUrgency(machines: Machine[]) {
  return [...machines].sort(
    (a, b) => URGENCY[a.status] - URGENCY[b.status] || a.name.localeCompare(b.name),
  );
}
