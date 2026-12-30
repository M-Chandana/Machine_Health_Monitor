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
