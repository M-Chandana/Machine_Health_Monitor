from app import create_app
from app.extensions import socketio
from app.worker import start_worker

app = create_app()

if __name__ == "__main__":
    start_worker(app)
    # Development server. Use a production server when deploying.
    socketio.run(app, host="0.0.0.0", port=5000, allow_unsafe_werkzeug=True)
