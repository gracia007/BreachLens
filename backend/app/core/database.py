"""
Database setup with SQLAlchemy.

- engine       : the connection to the database (SQLite file locally, PostgreSQL in production)
- SessionLocal : a factory that creates a new database "session" (a unit of work)
- Base         : parent class for all our table models
- get_db()     : FastAPI dependency that opens a session per request and always closes it
"""
from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from app.core.config import get_settings

settings = get_settings()

# Render/Heroku give URLs starting with "postgres://" but SQLAlchemy wants "postgresql://"
database_url = settings.database_url.replace("postgres://", "postgresql://", 1)

# SQLite needs this flag because FastAPI may use the connection from different threads
connect_args = {"check_same_thread": False} if database_url.startswith("sqlite") else {}

engine = create_engine(database_url, connect_args=connect_args, pool_pre_ping=True)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)


class Base(DeclarativeBase):
    pass


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
