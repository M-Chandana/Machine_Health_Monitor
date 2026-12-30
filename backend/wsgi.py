"""Entry point for a production server: gunicorn --workers 1 --threads 100 wsgi:app

Use one worker process. Live updates and the regular checks live in its memory.
"""
from run import app
from app.worker import start_worker

start_worker(app)
