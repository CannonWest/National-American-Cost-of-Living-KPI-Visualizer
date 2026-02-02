# ============================================================================
# Gunicorn Configuration - API Gateway
# ============================================================================
import multiprocessing
import os

# Server socket
bind = os.getenv("GUNICORN_BIND", "0.0.0.0:8080")

# Worker configuration - optimized for gateway (I/O bound)
workers = int(os.getenv("GUNICORN_WORKERS", multiprocessing.cpu_count() * 4))
worker_class = "uvicorn.workers.UvicornWorker"
worker_connections = int(os.getenv("GUNICORN_WORKER_CONNECTIONS", "2000"))
threads = int(os.getenv("GUNICORN_THREADS", "2"))

# Lifecycle settings
max_requests = int(os.getenv("GUNICORN_MAX_REQUESTS", "50000"))
max_requests_jitter = int(os.getenv("GUNICORN_MAX_REQUESTS_JITTER", "5000"))
timeout = int(os.getenv("GUNICORN_TIMEOUT", "60"))
keepalive = int(os.getenv("GUNICORN_KEEPALIVE", "2"))
graceful_timeout = int(os.getenv("GUNICORN_GRACEFUL_TIMEOUT", "30"))

# Logging
accesslog = "-"
errorlog = "-"
loglevel = os.getenv("GUNICORN_LOG_LEVEL", "info")
access_log_format = '%(h)s %(l)s %(u)s %(t)s "%(r)s" %(s)s %(b)s "%(f)s" "%(a)s" %(D)s %(L)s'

# Process naming
proc_name = "col-api-gateway"

# Server mechanics
daemon = False
pidfile = "/tmp/gateway.pid"

# Preload for memory efficiency
preload_app = True

def on_starting(server):
    """Called before master process initializes."""
    pass

def worker_int(worker):
    """Called when worker receives SIGINT or SIGQUIT."""
    pass
