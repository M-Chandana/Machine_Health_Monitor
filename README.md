# Machine Health Monitor

A React Native app that shows live machine sensor data, raises alerts and keeps
working on a weak or missing connection. It helps a plant team see which machine
needs attention, why, and what has been done about it.

Sensor data is simulated, so no hardware is needed.

| Folder | Contents |
|---|---|
| `backend/` | Flask API, alert rules and live updates |
| `simulator/` | Python script that sends sensor readings |
| `mobile/` | React Native app (Expo, TypeScript) |
| `docs/` | Design, build plan and API reference |

## Screenshots

| Machines | Machine detail | Alerts | Analytics |
|---|---|---|---|
| ![Machine list](docs/screenshots/machines.png) | ![Live charts](docs/screenshots/machine.png) | ![Alerts](docs/screenshots/alerts.png) | ![Analytics](docs/screenshots/analytics.png) |

Taken in the browser preview.

## Features

- Live temperature, pressure and vibration charts
- Alerts for sustained problems, not single odd readings
- Acknowledgements with notes, also while offline
- Saved data when there is no connection, with the time of the last update
- Daily averages, peaks and alert counts for managers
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
| `operator@example.com` | `demo1234` | Acknowledge alerts |
| `manager@example.com` | `demo1234` | See analytics |

These are for local demos only. Use `seed --password` to choose another password.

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

## Tests

```powershell
cd backend; .venv\Scripts\python -m pytest -n 4
cd simulator; ..\backend\.venv\Scripts\python -m pytest
cd mobile; npm test; npm run typecheck; npm run lint
```

## Limits

- Alert limits are demo values, not safety limits for real equipment.
- The included server is for development. Use HTTPS and a production server when deploying.
- Readings are kept forever. A real plant would need a clean-up job.
- Not yet tested on an iPhone.

More: [design](docs/design.md), [build plan](docs/plan.md), [API](docs/api.md)
