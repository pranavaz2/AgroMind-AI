import logging

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, DeclarativeBase

from app.core.config import get_settings

logger = logging.getLogger(__name__)

settings = get_settings()

# Cloud PostgreSQL requires SSL — add connect_args only for non-local connections
_is_local = "localhost" in settings.database_url or "127.0.0.1" in settings.database_url
_connect_args = {} if _is_local else {"sslmode": "require"}

engine = create_engine(
    settings.database_url,
    pool_pre_ping=True,
    pool_size=5,
    max_overflow=10,
    connect_args=_connect_args,
)

SessionLocal = sessionmaker(bind=engine, autocommit=False, autoflush=False)


class Base(DeclarativeBase):
    pass


def init_db() -> None:
    """Create all tables if they do not already exist.

    Mirrors the init_db() pattern from postgres.py but uses SQLAlchemy's
    metadata so every model registered against Base is handled automatically.
    """
    # Import models here so SQLAlchemy registers them on Base.metadata
    # before create_all is called — same idea as importing them at the top
    # of a psycopg2 init script.
    import app.db.models  # noqa: F401  (side-effect import)

    Base.metadata.create_all(bind=engine)
    logger.info("Database tables verified / created (create_all).")


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
