# API

Base URL during development: `http://<computer-ip>:5000`. All bodies are JSON.
Errors look like `{"error": "What went wrong."}`. Times are UTC, for example
`2026-01-01T10:00:00.000Z`.

| Endpoint | Who | Purpose |
|---|---|---|
| `GET /health` | Anyone | Check that the server runs |
| `POST /auth/login` | Anyone | Send `email` and `password`, get both tokens and the user |
| `POST /auth/refresh` | Refresh token | Get a new access token |
| `GET /machines` | Signed in | Machines with status and latest reading |
| `GET /machines/{id}/readings?range=1h` | Signed in | Chart history. `range` is `15m`, `1h` or `24h` |
| `POST /readings` | Sensor key | Save a reading. Send the key in `X-API-Key` |
| `GET /alerts?status=active` | Signed in | Newest 200 alerts. `status` is optional |
| `POST /alerts/{id}/ack` | Operator | Acknowledge, with an optional `note` |
| `GET /analytics/summary?days=7&machine_id=1` | Manager | Daily figures and alert counts. Both filters are optional |
| `POST /devices` | Signed in | Save this phone's `push_token` |
| `DELETE /devices` | Signed in | Remove this phone's `push_token` |

Send the access token as `Authorization: Bearer <token>`. An expired token returns
401, a malformed one 422.

If someone else acknowledged an alert first, the answer is 409 and contains the
saved `alert`. Repeating your own acknowledgement is safe and returns 200.

## Live updates

Connect with Socket.IO and send the access token as `auth.token`.

| Event | Sent when |
|---|---|
| `reading` | A reading is saved |
| `alert` | An alert is raised, upgraded, closed or acknowledged |
