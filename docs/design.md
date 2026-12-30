# Design

## Goal

Help a plant team see which machine needs attention, why, and what has been done
about it.

- **Operator:** watches machines, acknowledges alerts and adds notes.
- **Manager:** reviews alert history and trends.

Not included: controlling real machines, QR scanning, photos, fault prediction.

## Approaches considered

| Approach | Trade-off |
|---|---|
| **REST for history, Socket.IO for live values (chosen)** | Two channels to maintain, but charts load fast and update within seconds |
| Polling only | Simplest, but slow to show alerts and wasteful on weak networks |
| Hosted realtime database | Little server code, but no Python API and no control over alert rules |

## Flow

Simulator -> Flask API -> database and alert rules -> app. The app uses REST for
history, Socket.IO for live values and push notifications for alerts.

## Machine status

| Status | Meaning |
|---|---|
| critical | Has an open critical alert |
| no_data | No reading for 30 seconds |
| warning | Has an open warning alert |
| normal | Reporting, no open alerts |

A silent machine is never shown as normal.

## Alert rules

Demo values only, not safety limits for real equipment.

| Measure | Warning above | Critical above |
|---|---|---|
| Temperature (deg C) | 75 | 90 |
| Pressure (bar) | 8 | 10 |
| Vibration (mm/s) | 4.5 | 7 |

- Raise an alert after 3 readings in a row above a limit.
- Keep one open alert per machine and measure. Upgrade it if it becomes critical.
- Close it after readings stay normal for 1 minute.

## Roles

| Action | Operator | Manager |
|---|---|---|
| View machines and alerts | Yes | Yes |
| Acknowledge alerts and add notes | Yes | No |
| View analytics | No | Yes |

The server enforces these rules. The app only hides what a role cannot use.

## Offline

- Show cached data with an "Offline, last updated" banner.
- Queue acknowledgements and notes, then send them on reconnect.
- The server keeps the first acknowledgement.
- Refetch missed data when the live connection returns.

## Data volume

Long chart ranges are averaged on the server into at most 300 points. The seed
script creates past readings so charts and analytics are useful from the start.
