# Build plan

One complete path first, extras after it. Tests go in with the feature they cover.

1. **Backend base:** app factory, models, seed data, login.
2. **Live path:** receive readings, alert rules, socket events, simulator.
3. **App path:** login, dashboard, machine detail, live charts, alerts, acknowledge.
4. **Offline:** cache, banner, action queue, refetch on reconnect.
5. **Analytics and settings.**
6. **Push notifications:** last, because they need a development build.
7. **Extras:** search, dark mode, export, limits per machine, assigning and escalation,
   photos, maintenance, QR labels.

## Done when

- A new reading appears in the app within 3 seconds on a good connection.
- One sustained spike creates exactly one alert.
- Cached machines open without internet.
- An expired token refreshes without losing the screen.
