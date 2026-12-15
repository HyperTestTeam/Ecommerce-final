"""Compatibility WSGI entrypoint delegating to config.wsgi.application."""

from pathlib import Path
import sys

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from config.wsgi import application  # noqa: E402, F401
