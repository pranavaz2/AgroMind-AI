import uvicorn

from app.core.config import get_settings
from init_db import init_db


if __name__ == "__main__":
    # Auto-create all database tables on startup (same as postgres.py pattern)
    init_db()

    settings = get_settings()
    uvicorn.run(
        "app.main:app",
        host=settings.host,
        port=settings.port,
        reload=not settings.is_production,
    )
