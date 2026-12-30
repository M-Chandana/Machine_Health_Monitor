export type Role = 'operator' | 'manager';
export type Metric = 'temperature' | 'pressure' | 'vibration';
export type Severity = 'warning' | 'critical';
export type MachineStatus = Severity | 'normal' | 'no_data';
export type Range = '15m' | '1h' | '24h';

export type User = { id: number; email: string; role: Role };

export type Session = { access_token: string; refresh_token: string; user: User };

export type ReadingPoint = Record<Metric, number> & { recorded_at: string };
export type Reading = ReadingPoint & { machine_id: number };

export type Limits = Record<Metric, { warning: number; critical: number }>;

export type Machine = {
  id: number;
  name: string;
  location: string;
  status: MachineStatus;
  limits: Limits;
  latest: Reading | null;
};

export type Alert = {
  id: number;
  machine_id: number;
  machine_name: string;
  metric: Metric;
  value: number;
  severity: Severity;
  status: 'active' | 'resolved';
  created_at: string;
  resolved_at: string | null;
  acknowledged_by: string | null;
  acknowledged_at: string | null;
  note: string | null;
  assigned_to: string | null;
  escalated_at: string | null;
  photo_ids: number[];
};

export type MaintenanceTask = {
  id: number;
  machine_id: number;
  machine_name: string;
  title: string;
  interval_days: number;
  due_on: string;
  done_at: string | null;
  done_by: string | null;
};

export type DailyFigures = { date: string } & Record<Metric, { average: number; maximum: number }>;

export type Summary = {
  days: number;
  daily: DailyFigures[];
  alerts_per_machine: {
    machine_id: number;
    machine_name: string;
    total: number;
    critical: number;
  }[];
  unacknowledged: number;
};
