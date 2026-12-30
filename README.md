# Machine Health Monitor

A React Native app that shows live machine sensor data, raises alerts and keeps
working on a weak or missing connection. It helps a plant team see which machine
needs attention, why, and what has been done about it.

Sensor data is simulated, so no hardware is needed.

## Live demo

**[machine-health-monitor-iota.vercel.app](https://machine-health-monitor-iota.vercel.app)**

Sign in as `operator@example.com` or `manager@example.com` with the password `demo1234`.
The demo simulates the server in your browser, so changes are lost when you reload the page.
The Analytics section appears only for the manager.

[![The manager's view in a phone frame, with one critical machine](docs/screenshots/demo.png)](https://machine-health-monitor-iota.vercel.app)

| Folder | Contents |
|---|---|
| `backend/` | Flask API, alert rules and live updates |
| `simulator/` | Python script that sends sensor readings |
| `mobile/` | React Native app (Expo, TypeScript) |
| `docs/` | Design, build plan and API reference |

## Screenshots

| Machines | Machine detail | Analytics (manager only) |
|---|---|---|
| ![Machine list with search and filters](docs/screenshots/machines.png) | ![Live charts](docs/screenshots/machine.png) | ![Analytics](docs/screenshots/analytics.png) |

| Maintenance | Alerts, dark mode |
|---|---|
| ![Maintenance schedule](docs/screenshots/service.png) | ![Alerts in dark mode](docs/screenshots/alerts-dark.png) |

Taken in the browser preview.

## Features

- Live temperature, pressure and vibration charts
- Alerts for sustained problems, not single odd readings
- Alert limits that a manager can change for each machine
- Acknowledgements with notes, also while offline, and photos
- Alerts assigned to an operator, and passed to managers if nobody responds
- Maintenance schedule with reminders
- QR labels that open a machine's page
- Search and status filters
- Saved data when there is no connection, with the time of the last update
- Averages, peaks and alert counts over 7 or 30 days, with alert history as CSV
- Light and dark mode
- Push notifications in an installed build

## Run it

You need Python 3.11 or newer, Node 22 or newer, and a phone on the same Wi-Fi as
the computer. The commands below are for PowerShell on Windows.

### 1. Backend

```powershell
cd backend
python -m venv .venv
.venv\Scripts\pip install -r requirements.txt
copy .env.example .env
```

Fill in the two secrets in `.env`, then:

```powershell
.venv\Scripts\flask --app run seed
.venv\Scripts\python run.py
```

### 2. Simulator, in a second terminal

```powershell
backend\.venv\Scripts\python simulator\simulator.py
```

| Option | Effect |
|---|---|
| `--spike 2 --metric vibration --severity critical` | Start with a problem on machine 2 |
| `--silent 5` | Machine 5 stops reporting |

### 3. App, in a third terminal

```powershell
cd mobile
npm install
npm run go
```

Install Expo Go on the phone and scan the QR code. The app finds the server on
the same computer. If it cannot connect, allow Python through the Windows firewall
for private networks. To use another server, set `EXPO_PUBLIC_API_URL`.

`npm run web` opens a browser preview.

### Demo accounts

| Email | Password | Can do |
|---|---|---|
| `operator@example.com` | `demo1234` | Acknowledge alerts, add photos, complete maintenance |
| `operator2@example.com` | `demo1234` | The same, to try out assigning alerts |
| `manager@example.com` | `demo1234` | See analytics, export, assign alerts, change limits, plan maintenance |

These are for local demos only. Use `seed --password` to choose another password.

## Machine labels

```powershell
cd backend
.venv\Scripts\flask --app run labels
```

This writes `backend/labels.html` with one QR code per machine. Print it, or open it
on the computer, and scan a label with the button at the top of the Machines tab.

## Alerts nobody responds to

Managers are told when an active alert is not acknowledged within 10 minutes. Set
`ESCALATE_AFTER_MINUTES` in `backend/.env` to change this. The alert is marked in
the app. The notification itself needs push, as described below.

## Push notifications

Push does not work in Expo Go. It needs a development build:

1. Create a free Expo account and run `npx eas-cli@latest init` in `mobile/`.
2. Add Android credentials with the
   [Expo guide for FCM](https://docs.expo.dev/push-notifications/fcm-credentials/).
3. Run `npx eas-cli@latest build --platform android --profile development` and
   install the result on the phone.
4. Set `PUSH_ENABLED=true` in `backend/.env` and restart the backend.
5. Start the app with `npm start` and turn on notifications in Settings.

An iPhone also needs a paid Apple Developer account.

## Deploy

### Demo page

Import this repository in Vercel with `mobile` as the root directory and deploy. The page
shows the app inside a phone frame. It needs no server: `mobile/src/demo/` follows the same
rules as the Flask server, but runs in the visitor's browser with simulated machines.
Every visitor gets their own copy, which starts again when the page is reloaded.

### With the real server

1. In Render choose New > Blueprint and select this repository. Enter a password for the
   demo accounts when asked. The settings are in `render.yaml`.
2. In Vercel set `EXPO_PUBLIC_API_URL` to the Render address, such as
   `https://example.onrender.com`, and deploy again. The page then uses that server.

On Render's free plan the server sleeps after 15 minutes without visitors. The next visit
takes about a minute, and the demo data starts again from the beginning.

## Tests

```powershell
cd backend; .venv\Scripts\python -m pytest -n 4
cd simulator; ..\backend\.venv\Scripts\python -m pytest
cd mobile; npm test; npm run typecheck; npm run lint
```

## Limits

- Alert limits are demo values, not safety limits for real equipment.
- The hosted version is a demo. Real use needs a permanent database, personal accounts and a
  limit on wrong password attempts.
- Photos and maintenance changes need a connection. Only acknowledgements wait offline.
- Readings are kept forever. A real plant would need a clean-up job.
- Not yet tested on an iPhone.

More: [design](docs/design.md), [build plan](docs/plan.md), [API](docs/api.md)
