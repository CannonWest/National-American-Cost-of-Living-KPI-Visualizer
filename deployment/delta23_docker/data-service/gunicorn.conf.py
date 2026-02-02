# ============================================================================
# Gunicorn Configuration - Data Service
# ============================================================================
import multiprocessing
import os

# Server socket binding
bind = os.getenv("GUNICORN_BIND", "0.0.0.0:8000")

# Worker processes - auto-detect CPU cores
workers = int(os.getenv("GUNICORN_WORKERS", multiprocessing.cpu_count() * 2 + 1))
worker_class = "uvicorn.workers.UvicornWorker"

# Worker connections and threads
worker_connections = int(os.getenv("GUNICORN_WORKER_CONNECTIONS", "1000"))
threads = int(os.getenv("GUNICORN_THREADS", "4"))

# Worker lifecycle
max_requests = int(os.getenv("GUNICORN_MAX_REQUESTS", "10000"))
max_requests_jitter = int(os.getenv("GUNICORN_MAX_REQUESTS_JITTER", "1000"))
timeout = int(os.getenv("GUNICORN_TIMEOUT", "120"))
keepalive = int(os.getenv("GUNICORN_KEEPALIVE", "5"))
graceful_timeout = int(os.getenv("GUNICORN_GRACEFUL_TIMEOUT", "30"))

# Logging
accesslog = "-"  # Log to stdout
errorlog = "-"   # Log to stderr
loglevel = os.getenv("GUNICORN_LOG_LEVEL", "info")
access_log_format = '%(h)s %(l)s %(u)s %(t)s "%(r)s" %(s)s %(b)s "%(f)s" "%(a)s" %(D)s'

# Process naming
proc_name = "col-data-service"

# Server mechanics
daemon = False
pidfile = "/tmp/gunicorn.pid"

# SSL (if enabled)
keyfile = os.getenv("GUNICORN_SSL_KEY", "")
certfile = os.getenv("GUNICORN_SSL_CERT", "")

# Preload application for memory efficiency
preload_app = True

def on_starting(server):
    """Called just before the master process is initialized."""
    pass

def on_reload(server):
    """Called when receiving SIGHUP signal."""
    pass

def when_ready(server):
    """Called just after the server is started."""
    pass

def worker_int(worker):
    """Called when a worker receives SIGINT or SIGQUIT."""
    pass

def on_exit(server):
    """Called just before exiting Gunicorn."""
    pass
