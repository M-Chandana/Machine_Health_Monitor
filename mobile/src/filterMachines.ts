import type { Machine, MachineStatus } from '@/api/types';

/** Match every typed word against the name and location, in any order. */
export function filterMachines(machines: Machine[], search: string, status: MachineStatus | null) {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  return machines.filter((machine) => {
    const text = `${machine.name} ${machine.location}`.toLowerCase();
    return (status === null || machine.status === status) && words.every((w) => text.includes(w));
  });
}
