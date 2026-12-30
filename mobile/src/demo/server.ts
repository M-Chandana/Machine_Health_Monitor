import type {
  Alert,
  Limits,
  Machine,
  MaintenanceTask,
  Metric,
  Range,
  Reading,
  ReadingPoint,
  Severity,
  Summary,
  User,
} from '@/api/types';

/**
 * Stands in for the Flask server on the public demo page. It follows the same rules, but
 * runs in the visitor's browser and forgets everything when the page is loaded again.
 */

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export const TICK_MS = 2 * SECOND;
export const DEMO_PASSWORD = 'demo1234';

const READINGS_TO_ALERT = 3;
const NORMAL_TIME_TO_CLOSE = MINUTE;
const ESCALATE_AFTER = 10 * MINUTE;
const SILENT_AFTER = 30 * SECOND;
const HISTORY_DAYS = 30;
const MAX_CHART_POINTS = 300;
const MAX_PHOTOS = 5;
const SPIKE_STEPS = 15;
const SPIKE_CHANCE = 0.002;
const FIRST_SPIKE_MACHINE = 3;

const RANGES: Record<Range, number> = { '15m': 15 * MINUTE, '1h': HOUR, '24h': DAY };
const METRICS: Metric[] = ['temperature', 'pressure', 'vibration'];

const USERS: User[] = [
  { id: 1, email: 'operator@example.com', role: 'operator' },
  { id: 2, email: 'manager@example.com', role: 'manager' },
  { id: 3, email: 'operator2@example.com', role: 'operator' },
];

const DEFAULT_LIMITS: Limits = {
  temperature: { warning: 75, critical: 90 },
  pressure: { warning: 8, critical: 10 },
  vibration: { warning: 4.5, critical: 7 },
};

const MACHINES: [name: string, location: string, task: string, every: number, dueIn: number][] = [
  ['CNC Mill 1', 'Hall A', 'Change coolant', 90, 21],
  ['CNC Mill 2', 'Hall A', 'Check spindle bearings', 60, 9],
  ['Hydraulic Press', 'Hall A', 'Replace hydraulic oil', 180, -2],
  ['Air Compressor', 'Utility Room', 'Clean air filter', 14, 0],
  ['Cooling Pump', 'Utility Room', 'Inspect pump seals', 30, 3],
  ['Conveyor Motor', 'Hall B', 'Check belt tension', 30, 12],
  ['Packaging Unit', 'Hall B', 'Lubricate guide rails', 14, 6],
  ['Injection Moulder', 'Hall C', 'Clean mould surfaces', 7, 1],
];

const NORMAL: Record<Metric, number> = { temperature: 60, pressure: 6, vibration: 2 };
const JITTER: Record<Metric, number> = { temperature: 0.6, pressure: 0.08, vibration: 0.08 };
const SPIKES: Record<Severity, Record<Metric, number>> = {
  warning: { temperature: 82, pressure: 9, vibration: 5.6 },
  critical: { temperature: 97, pressure: 11.2, vibration: 8.3 },
};
const NOTES: Record<Metric, string> = {
  temperature: 'Cleaned the cooling fan filter.',
  pressure: 'Adjusted the relief valve.',
  vibration: 'Tightened the mounting bolts.',
};

type SimulatedMachine = {
  id: number;
  name: string;
  location: string;
  limits: Limits;
  readings: Reading[];
  base: Record<Metric, number>;
  values: Record<Metric, number>;
  spike: { metric: Metric; target: number; steps: number } | null;
};

type Event = { type: 'reading'; data: Reading } | { type: 'alert'; data: Alert };
type Request = { method?: string; body?: unknown; token?: string };

export class DemoError extends Error {
  readonly status: number;
  readonly alert?: Alert;

  constructor(status: number, message: string, alert?: Alert) {
    super(message);
    this.status = status;
    this.alert = alert;
  }
}

const iso = (time: number) => new Date(time).toISOString();
const isoDay = (time: number) => iso(time).slice(0, 10);
const round = (value: number) => Math.round(value * 100) / 100;
const average = (values: number[]) =>
  round(values.reduce((sum, value) => sum + value, 0) / values.length);

function level(limits: Limits, metric: Metric, value: number): Severity | null {
  if (value > limits[metric].critical) return 'critical';
  return value > limits[metric].warning ? 'warning' : null;
}

/** Stop spreadsheets from running text that someone typed as a formula. */
function csvCell(value: string | number | null) {
  let text = String(value ?? '');
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export class DemoServer {
  private machines: SimulatedMachine[];
  private alerts: Alert[] = [];
  private tasks: MaintenanceTask[];
  private photos = new Map<number, Blob>();
  private listeners = new Set<(event: Event) => void>();
  private nextId = 1000;
  private readonly now: () => number;
  private readonly random: () => number;

  constructor(now: () => number = Date.now, random: () => number = Math.random) {
    this.now = now;
    this.random = random;
    this.machines = MACHINES.map(([name, location], index) =>
      this.createMachine(index, name, location),
    );
    this.tasks = MACHINES.map(([, , title, every, dueIn], index) =>
      this.createTask(this.machines[index], title, every, isoDay(now() + dueIn * DAY)),
    );
    this.createPastAlerts();
    this.startSpike(this.machine(FIRST_SPIKE_MACHINE), 'temperature', 'critical');
  }

  subscribe(listener: (event: Event) => void) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /** Send one new reading from every machine, as the simulator script does. */
  tick() {
    for (const machine of this.machines) this.receive(machine, this.nextReading(machine));
    this.escalate();
  }

  startSpike(machine: { id: number }, metric: Metric, severity: Severity) {
    const target = SPIKES[severity][metric];
    this.machine(machine.id).spike = { metric, target, steps: SPIKE_STEPS };
  }

  handle(path: string, { method = 'GET', body, token }: Request = {}): unknown {
    const url = new URL(path, 'http://demo');
    const [, area, id, action] = url.pathname.split('/');
    const route = [method, area, /^\d+$/.test(id ?? '') ? ':id' : id, action]
      .filter(Boolean)
      .join(' ');
    const input = (body ?? {}) as Record<string, unknown>;

    if (route === 'POST auth login') return this.login(input);
    const user = USERS.find((candidate) => token === `demo-${candidate.id}`);
    if (!user) throw new DemoError(401, 'Sign in again.');
    const only = (role: User['role']) => {
      if (user.role !== role) throw new DemoError(403, `Only for the ${role} role.`);
    };

    switch (route) {
      case 'POST auth refresh':
        return { access_token: token };
      case 'GET auth operators':
        only('manager');
        return USERS.filter((candidate) => candidate.role === 'operator');
      case 'GET machines':
        return this.listMachines();
      case 'GET machines :id readings':
        return this.history(this.machine(Number(id)), url.searchParams.get('range') as Range);
      case 'PUT machines :id limits':
        only('manager');
        return this.setLimits(this.machine(Number(id)), input as Limits);
      case 'GET alerts':
        return this.alerts.slice(0, 200);
      case 'GET alerts export':
        only('manager');
        return this.exportAlerts(Number(url.searchParams.get('days') ?? 30));
      case 'POST alerts :id ack':
        only('operator');
        return this.acknowledge(this.alert(Number(id)), user, input.note);
      case 'PUT alerts :id assignee':
        only('manager');
        return this.assign(this.alert(Number(id)), input.user_id);
      case 'POST alerts :id photos':
        only('operator');
        return this.addPhoto(this.alert(Number(id)), (body as FormData).get('photo'));
      case 'GET photos :id':
        return this.photo(Number(id));
      case 'GET maintenance':
        return [...this.tasks].sort((a, b) => a.due_on.localeCompare(b.due_on) || a.id - b.id);
      case 'POST maintenance':
        only('manager');
        return this.addTask(input);
      case 'POST maintenance :id done':
        only('operator');
        return this.completeTask(this.task(Number(id)), user, input.due_on);
      case 'DELETE maintenance :id': {
        only('manager');
        const task = this.task(Number(id));
        this.tasks = this.tasks.filter((other) => other !== task);
        return null;
      }
      case 'GET analytics summary':
        only('manager');
        return this.summary(Number(url.searchParams.get('days') ?? 7));
      default:
        throw new DemoError(404, 'This is not part of the demo.');
    }
  }

  private login({ email, password }: Record<string, unknown>) {
    const user = USERS.find((candidate) => candidate.email === String(email).trim().toLowerCase());
    if (!user || password !== DEMO_PASSWORD) {
      throw new DemoError(401, 'Email or password is incorrect.');
    }
    const token = `demo-${user.id}`;
    return { access_token: token, refresh_token: token, user };
  }

  // Machines and readings

  private machine(id: number) {
    const machine = this.machines.find((candidate) => candidate.id === id);
    if (!machine) throw new DemoError(404, 'Machine not found.');
    return machine;
  }

  private createMachine(index: number, name: string, location: string): SimulatedMachine {
    const base = { ...NORMAL };
    for (const metric of METRICS) base[metric] *= 0.92 + this.random() * 0.13;
    const machine: SimulatedMachine = {
      id: index + 1,
      name,
      location,
      limits: DEFAULT_LIMITS,
      readings: [],
      base,
      values: { ...base },
      spike: null,
    };
    const now = this.now();
    // The last hour is denser. Next to live readings, a slow pace would look like silence.
    for (let time = now - DAY; time < now - HOUR; time += 2 * MINUTE) {
      machine.readings.push(this.nextReading(machine, time, 0));
    }
    for (let time = now - HOUR; time <= now; time += 20 * SECOND) {
      machine.readings.push(this.nextReading(machine, time, 0));
    }
    return machine;
  }

  private noise() {
    return this.random() + this.random() + this.random() - 1.5;
  }

  /** Values wander around normal, with an occasional spike. */
  private nextReading(machine: SimulatedMachine, time = this.now(), chance = SPIKE_CHANCE) {
    if (!machine.spike && this.random() < chance) {
      const metric = METRICS[Math.floor(this.random() * METRICS.length)];
      this.startSpike(machine, metric, this.random() < 0.5 ? 'warning' : 'critical');
    }
    const { spike, values, base } = machine;
    if (spike?.steps === 0) {
      values[spike.metric] = base[spike.metric];
      machine.spike = null;
    }
    for (const metric of METRICS) {
      const jitter = this.noise() * 2 * JITTER[metric];
      values[metric] =
        machine.spike?.metric === metric
          ? machine.spike.target + jitter
          : values[metric] + (base[metric] - values[metric]) * 0.1 + jitter;
    }
    if (machine.spike) machine.spike.steps -= 1;
    return {
      machine_id: machine.id,
      temperature: round(values.temperature),
      pressure: round(values.pressure),
      vibration: round(values.vibration),
      recorded_at: iso(time),
    };
  }

  private receive(machine: SimulatedMachine, reading: Reading) {
    const oldest = iso(this.now() - DAY);
    machine.readings.push(reading);
    while (machine.readings[0].recorded_at < oldest) machine.readings.shift();
    this.send({ type: 'reading', data: reading });
    for (const metric of METRICS) this.checkLimits(machine, metric, reading);
  }

  private listMachines(): Machine[] {
    return this.machines.map(({ id, name, location, limits, readings }) => {
      const latest = readings.at(-1)!;
      const open = this.alerts.filter((a) => a.machine_id === id && a.status === 'active');
      const silent = this.now() - Date.parse(latest.recorded_at) > SILENT_AFTER;
      const status = open.some((alert) => alert.severity === 'critical')
        ? 'critical'
        : silent
          ? 'no_data'
          : open.length > 0
            ? 'warning'
            : 'normal';
      return { id, name, location, limits, latest, status };
    });
  }

  private history(machine: SimulatedMachine, range: Range): ReadingPoint[] {
    const span = RANGES[range];
    if (!span) throw new DemoError(400, 'range must be one of: 15m, 1h, 24h.');
    const start = this.now() - span;
    const slots = new Map<number, Reading[]>();
    for (const reading of machine.readings) {
      const age = Date.parse(reading.recorded_at) - start;
      if (age < 0) continue;
      const slot = Math.min(Math.floor((age / span) * MAX_CHART_POINTS), MAX_CHART_POINTS - 1);
      slots.set(slot, [...(slots.get(slot) ?? []), reading]);
    }
    return [...slots.values()].map((group) => ({
      recorded_at: group.at(-1)!.recorded_at,
      temperature: average(group.map((reading) => reading.temperature)),
      pressure: average(group.map((reading) => reading.pressure)),
      vibration: average(group.map((reading) => reading.vibration)),
    }));
  }

  private setLimits(machine: SimulatedMachine, wanted: Limits) {
    for (const metric of METRICS) {
      const { warning, critical } = wanted[metric] ?? {};
      if (!(warning > 0 && critical > warning)) {
        throw new DemoError(400, `The ${metric} warning limit must be below the critical limit.`);
      }
    }
    machine.limits = wanted;
    return wanted;
  }

  // Alerts

  private send(event: Event) {
    this.listeners.forEach((listener) => listener(event));
  }

  private alert(id: number) {
    const alert = this.alerts.find((candidate) => candidate.id === id);
    if (!alert) throw new DemoError(404, 'Alert not found.');
    return alert;
  }

  /** Alerts are replaced, never changed in place, so the app notices every update. */
  private update(alert: Alert, changes: Partial<Alert>) {
    const changed = { ...alert, ...changes };
    this.alerts = this.alerts.map((other) => (other.id === alert.id ? changed : other));
    this.send({ type: 'alert', data: changed });
    return changed;
  }

  private createAlert(
    machine: SimulatedMachine,
    metric: Metric,
    severity: Severity,
    value: number,
    time: number,
  ): Alert {
    return {
      id: this.nextId++,
      machine_id: machine.id,
      machine_name: machine.name,
      metric,
      value,
      severity,
      status: 'active',
      created_at: iso(time),
      resolved_at: null,
      acknowledged_by: null,
      acknowledged_at: null,
      note: null,
      assigned_to: null,
      escalated_at: null,
      photo_ids: [],
    };
  }

  private checkLimits(machine: SimulatedMachine, metric: Metric, reading: Reading) {
    const { limits, readings } = machine;
    const levels = readings.slice(-READINGS_TO_ALERT).map((r) => level(limits, metric, r[metric]));
    const sustained = levels.includes(null)
      ? null
      : levels.includes('warning')
        ? 'warning'
        : 'critical';
    const open = this.alerts.find(
      (a) => a.machine_id === machine.id && a.metric === metric && a.status === 'active',
    );
    const time = Date.parse(reading.recorded_at);

    if (!open) {
      if (!sustained) return;
      const alert = this.createAlert(machine, metric, sustained, reading[metric], time);
      this.alerts = [alert, ...this.alerts];
      this.send({ type: 'alert', data: alert });
    } else if (sustained === 'critical' && open.severity === 'warning') {
      this.update(open, { severity: 'critical', value: reading[metric] });
    } else {
      const lastHigh = readings.findLastIndex((r) => level(limits, metric, r[metric]));
      const firstNormal = readings[lastHigh + 1];
      if (firstNormal && time - Date.parse(firstNormal.recorded_at) >= NORMAL_TIME_TO_CLOSE) {
        this.update(open, { status: 'resolved', resolved_at: reading.recorded_at });
      }
    }
  }

  private escalate() {
    for (const alert of this.alerts) {
      const waiting = alert.status === 'active' && !alert.acknowledged_by && !alert.escalated_at;
      if (waiting && this.now() - Date.parse(alert.created_at) >= ESCALATE_AFTER) {
        this.update(alert, { escalated_at: iso(this.now()) });
      }
    }
  }

  private createPastAlerts() {
    for (const machine of this.machines) {
      for (let day = 1; day < HISTORY_DAYS; day++) {
        // Later machines have more trouble, so the analytics have something to compare.
        if (this.random() > 0.06 * machine.id) continue;
        const metric = METRICS[Math.floor(this.random() * METRICS.length)];
        const severity: Severity = this.random() < 0.5 ? 'warning' : 'critical';
        const time = this.now() - day * DAY - this.random() * 12 * HOUR;
        this.alerts.push({
          ...this.createAlert(machine, metric, severity, SPIKES[severity][metric], time),
          status: 'resolved',
          resolved_at: iso(time + 10 * MINUTE),
          acknowledged_by: USERS[0].email,
          acknowledged_at: iso(time + 4 * MINUTE),
          note: NOTES[metric],
        });
      }
    }
    this.alerts.sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  private acknowledge(alert: Alert, user: User, note: unknown) {
    if (alert.acknowledged_by === user.email) return alert;
    if (alert.acknowledged_by) {
      throw new DemoError(409, 'Someone else already acknowledged this.', alert);
    }
    return this.update(alert, {
      acknowledged_by: user.email,
      acknowledged_at: iso(this.now()),
      note: (typeof note === 'string' && note.trim().slice(0, 500)) || null,
    });
  }

  private assign(alert: Alert, userId: unknown) {
    if (alert.status !== 'active') throw new DemoError(409, 'This alert is already closed.');
    if (userId === null) return this.update(alert, { assigned_to: null });
    const user = USERS.find((candidate) => candidate.id === userId);
    if (user?.role !== 'operator') throw new DemoError(400, 'Choose an operator.');
    return this.update(alert, { assigned_to: user.email });
  }

  private addPhoto(alert: Alert, photo: unknown) {
    if (alert.photo_ids.length >= MAX_PHOTOS) {
      throw new DemoError(409, `An alert can have at most ${MAX_PHOTOS} photos.`);
    }
    if (!(photo instanceof Blob) || !['image/jpeg', 'image/png'].includes(photo.type)) {
      throw new DemoError(400, 'Send a JPEG or PNG photo.');
    }
    const id = this.nextId++;
    this.photos.set(id, photo);
    return this.update(alert, { photo_ids: [...alert.photo_ids, id] });
  }

  private photo(id: number) {
    const photo = this.photos.get(id);
    if (!photo) throw new DemoError(404, 'Photo not found.');
    return photo;
  }

  private exportAlerts(days: number) {
    const since = iso(this.now() - days * DAY);
    const header =
      'Machine,Measure,Value,Severity,Status,Started (UTC),Closed (UTC),Assigned to,' +
      'Escalated (UTC),Acknowledged by,Acknowledged (UTC),Note';
    const rows = this.alerts
      .filter((alert) => alert.created_at >= since)
      .map((a) =>
        [
          a.machine_name,
          a.metric,
          a.value,
          a.severity,
          a.status,
          a.created_at,
          a.resolved_at,
          a.assigned_to,
          a.escalated_at,
          a.acknowledged_by,
          a.acknowledged_at,
          a.note,
        ]
          .map(csvCell)
          .join(','),
      );
    return [header, ...rows].join('\r\n');
  }

  // Maintenance

  private task(id: number) {
    const task = this.tasks.find((candidate) => candidate.id === id);
    if (!task) throw new DemoError(404, 'Task not found.');
    return task;
  }

  private createTask(
    machine: SimulatedMachine,
    title: string,
    interval_days: number,
    due_on: string,
  ): MaintenanceTask {
    return {
      id: this.nextId++,
      machine_id: machine.id,
      machine_name: machine.name,
      title,
      interval_days,
      due_on,
      done_at: null,
      done_by: null,
    };
  }

  private addTask({ machine_id, title, interval_days, due_on }: Record<string, unknown>) {
    const name = typeof title === 'string' ? title.trim() : '';
    if (!name || name.length > 120) {
      throw new DemoError(400, 'Enter a task of up to 120 characters.');
    }
    const every = Number(interval_days);
    if (!Number.isInteger(every) || every < 1 || every > 730) {
      throw new DemoError(400, 'Repeat every 1 to 730 days.');
    }
    const due = typeof due_on === 'string' ? due_on : isoDay(this.now() + every * DAY);
    const task = this.createTask(this.machine(Number(machine_id)), name, every, due);
    this.tasks = [...this.tasks, task];
    return task;
  }

  private completeTask(task: MaintenanceTask, user: User, dueOn: unknown) {
    if (task.due_on !== dueOn) throw new DemoError(409, 'This was already marked as done.');
    const now = this.now();
    const done = {
      ...task,
      due_on: isoDay(now + task.interval_days * DAY),
      done_at: iso(now),
      done_by: user.email,
    };
    this.tasks = this.tasks.map((other) => (other === task ? done : other));
    return done;
  }

  // Analytics

  /** Past days are made up from the machine's normal values and that day's alerts. */
  private figures(day: string, metric: Metric) {
    const peaks = this.alerts
      .filter((alert) => alert.metric === metric && alert.created_at.startsWith(day))
      .map((alert) => alert.value);
    const measured = this.machines.flatMap((machine) =>
      machine.readings.filter((r) => r.recorded_at.startsWith(day)).map((r) => r[metric]),
    );
    const usual = this.machines.map((machine) => machine.base[metric]);
    // The day itself decides the variation, so the figures stay the same on every visit.
    const variation = 1 + ((Number(day.slice(8)) * 7) % 5) / 200;
    const highest = Math.max(...usual) * 1.05;
    return {
      average:
        measured.length > 0 ? average(measured) : round((average(usual) as number) * variation),
      maximum: round([...peaks, ...measured].reduce((a, b) => Math.max(a, b), highest)),
    };
  }

  private summary(days: number): Summary {
    if (!(days >= 1 && days <= HISTORY_DAYS)) {
      throw new DemoError(400, `days must be between 1 and ${HISTORY_DAYS}.`);
    }
    const dates = Array.from({ length: days }, (_, i) => isoDay(this.now() - (days - 1 - i) * DAY));
    const recent = this.alerts.filter((alert) => alert.created_at >= dates[0]);
    return {
      days,
      daily: dates.map((date) => ({
        date,
        temperature: this.figures(date, 'temperature'),
        pressure: this.figures(date, 'pressure'),
        vibration: this.figures(date, 'vibration'),
      })),
      alerts_per_machine: this.machines
        .map(({ id, name }) => {
          const own = recent.filter((alert) => alert.machine_id === id);
          const critical = own.filter((alert) => alert.severity === 'critical').length;
          return { machine_id: id, machine_name: name, total: own.length, critical };
        })
        .sort((a, b) => b.total - a.total || a.machine_name.localeCompare(b.machine_name)),
      unacknowledged: this.alerts.filter((a) => a.status === 'active' && !a.acknowledged_by).length,
    };
  }
}
