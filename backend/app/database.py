from sqlalchemy import create_engine, text
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from app.config import settings

engine = create_engine(
    settings.db_url,
    pool_pre_ping=True,
    connect_args={"connect_timeout": 10} if settings.db_url.startswith("postgresql") else {},
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    pass


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db():
    from app import models  # noqa: F401

    Base.metadata.create_all(bind=engine)

    if engine.dialect.name != "postgresql":
        return

    with engine.begin() as conn:
        conn.execute(
            text(
                "ALTER TABLE users ADD COLUMN IF NOT EXISTS username VARCHAR(50) UNIQUE"
            )
        )
        conn.execute(
            text(
                "ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash VARCHAR(255)"
            )
        )
        conn.execute(
            text("ALTER TABLE users ADD COLUMN IF NOT EXISTS birthday DATE")
        )
        conn.execute(
            text("ALTER TABLE albums ADD COLUMN IF NOT EXISTS bgm_url TEXT")
        )
        conn.execute(
            text(
                "ALTER TABLE albums ADD COLUMN IF NOT EXISTS invite_code VARCHAR(8) UNIQUE"
            )
        )
        conn.execute(
            text(
                "ALTER TABLE albums ADD COLUMN IF NOT EXISTS star_sentence_en VARCHAR(200)"
            )
        )
        conn.execute(
            text(
                "ALTER TABLE albums ADD COLUMN IF NOT EXISTS anniversary_date DATE"
            )
        )
        conn.execute(
            text(
                "ALTER TABLE albums ADD COLUMN IF NOT EXISTS meeting_location VARCHAR(100)"
            )
        )
        conn.execute(
            text(
                "ALTER TABLE albums ADD COLUMN IF NOT EXISTS constellation_data TEXT"
            )
        )
        conn.execute(
            text(
                "ALTER TABLE albums ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ"
            )
        )
        conn.execute(
            text(
                "ALTER TABLE photos ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW()"
            )
        )
        conn.execute(
            text(
                "ALTER TABLE photo_ratings ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW()"
            )
        )
        conn.execute(
            text(
                "ALTER TABLE photos ADD COLUMN IF NOT EXISTS taken_at TIMESTAMPTZ"
            )
        )
        conn.execute(
            text(
                "ALTER TABLE photos ADD COLUMN IF NOT EXISTS camera_model VARCHAR(120)"
            )
        )
        conn.execute(
            text(
                "ALTER TABLE photos ADD COLUMN IF NOT EXISTS content_hash VARCHAR(64)"
            )
        )
        conn.execute(
            text(
                "CREATE INDEX IF NOT EXISTS ix_photos_content_hash ON photos (content_hash)"
            )
        )
        conn.execute(
            text(
                """
                CREATE TABLE IF NOT EXISTS time_capsules (
                    id UUID PRIMARY KEY,
                    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                    title VARCHAR(100) NOT NULL,
                    body TEXT,
                    album_id UUID REFERENCES albums(id) ON DELETE SET NULL,
                    photo_id UUID REFERENCES photos(id) ON DELETE SET NULL,
                    image_url TEXT,
                    unlock_years INTEGER NOT NULL,
                    unlock_at TIMESTAMPTZ NOT NULL,
                    status VARCHAR(20) NOT NULL DEFAULT 'sealed',
                    notified_at TIMESTAMPTZ,
                    opened_at TIMESTAMPTZ,
                    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
                )
                """
            )
        )
        conn.execute(
            text(
                "CREATE INDEX IF NOT EXISTS ix_time_capsules_user_id ON time_capsules (user_id)"
            )
        )
        conn.execute(
            text(
                "CREATE INDEX IF NOT EXISTS ix_time_capsules_unlock_at ON time_capsules (unlock_at)"
            )
        )
        conn.execute(
            text(
                "CREATE INDEX IF NOT EXISTS ix_time_capsules_status ON time_capsules (status)"
            )
        )
        conn.execute(
            text(
                "ALTER TABLE albums ADD COLUMN IF NOT EXISTS mosaic_enabled BOOLEAN NOT NULL DEFAULT FALSE"
            )
        )
        conn.execute(
            text(
                "ALTER TABLE albums ADD COLUMN IF NOT EXISTS mosaic_closed_at TIMESTAMPTZ"
            )
        )
        conn.execute(
            text(
                "ALTER TABLE albums ADD COLUMN IF NOT EXISTS mosaic_image_url TEXT"
            )
        )
        conn.execute(
            text(
                """
                CREATE TABLE IF NOT EXISTS mosaic_cells (
                    id UUID PRIMARY KEY,
                    album_id UUID NOT NULL REFERENCES albums(id) ON DELETE CASCADE,
                    cell_index INTEGER NOT NULL,
                    row INTEGER NOT NULL,
                    col INTEGER NOT NULL,
                    r INTEGER NOT NULL,
                    g INTEGER NOT NULL,
                    b INTEGER NOT NULL,
                    photo_id UUID NOT NULL REFERENCES photos(id) ON DELETE CASCADE,
                    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
                    nickname VARCHAR(50),
                    placed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                    CONSTRAINT uq_mosaic_album_cell UNIQUE (album_id, cell_index),
                    CONSTRAINT uq_mosaic_album_photo UNIQUE (album_id, photo_id)
                )
                """
            )
        )
        conn.execute(
            text(
                "CREATE INDEX IF NOT EXISTS ix_mosaic_cells_album_id ON mosaic_cells (album_id)"
            )
        )
        conn.execute(
            text(
                """
                CREATE TABLE IF NOT EXISTS star_companions (
                    album_id UUID PRIMARY KEY REFERENCES albums(id) ON DELETE CASCADE,
                    warmth INTEGER NOT NULL DEFAULT 10,
                    streak_days INTEGER NOT NULL DEFAULT 0,
                    last_bond_date DATE,
                    activity_date DATE,
                    today_open_owner BOOLEAN NOT NULL DEFAULT FALSE,
                    today_open_partner BOOLEAN NOT NULL DEFAULT FALSE,
                    today_listen_owner BOOLEAN NOT NULL DEFAULT FALSE,
                    today_listen_partner BOOLEAN NOT NULL DEFAULT FALSE,
                    today_pages_owner BOOLEAN NOT NULL DEFAULT FALSE,
                    today_pages_partner BOOLEAN NOT NULL DEFAULT FALSE,
                    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
                )
                """
            )
        )
