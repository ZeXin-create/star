import uuid
from datetime import date, datetime

from sqlalchemy import Boolean, Date, DateTime, ForeignKey, Integer, Numeric, String, Text, Uuid, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


def new_uuid() -> uuid.UUID:
    return uuid.uuid4()


class User(Base):
    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=new_uuid)
    username: Mapped[str | None] = mapped_column(String(50), unique=True, nullable=True)
    email: Mapped[str | None] = mapped_column(String(255), unique=True, nullable=True)
    phone: Mapped[str | None] = mapped_column(String(50), unique=True, nullable=True)
    password_hash: Mapped[str | None] = mapped_column(String(255), nullable=True)
    nickname: Mapped[str | None] = mapped_column(String(100), nullable=True)
    birthday: Mapped[date | None] = mapped_column(Date, nullable=True)
    avatar_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    role: Mapped[str] = mapped_column(String(20), default="user")
    is_paid: Mapped[bool] = mapped_column(Boolean, default=False)
    paid_expire_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=datetime.utcnow, onupdate=datetime.utcnow
    )

    albums: Mapped[list["Album"]] = relationship(back_populates="user", foreign_keys="Album.user_id")


class Album(Base):
    __tablename__ = "albums"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=new_uuid)
    user_id: Mapped[uuid.UUID] = mapped_column(Uuid, ForeignKey("users.id", ondelete="CASCADE"))
    partner_user_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    share_id: Mapped[str] = mapped_column(String(12), unique=True, index=True)
    name: Mapped[str] = mapped_column(String(50))
    cover_photo_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    star_sentence: Mapped[str | None] = mapped_column(String(200), nullable=True)
    star_sentence_en: Mapped[str | None] = mapped_column(String(200), nullable=True)
    theme_type: Mapped[str] = mapped_column(String(20), default="default")
    bgm_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    invite_code: Mapped[str | None] = mapped_column(String(8), unique=True, nullable=True, index=True)
    anniversary_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    meeting_location: Mapped[str | None] = mapped_column(String(100), nullable=True)
    constellation_data: Mapped[str | None] = mapped_column(Text, nullable=True)
    is_public: Mapped[bool] = mapped_column(Boolean, default=False)
    mosaic_enabled: Mapped[bool] = mapped_column(Boolean, default=False)
    mosaic_closed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    mosaic_image_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    view_count: Mapped[int] = mapped_column(Integer, default=0)
    deleted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=datetime.utcnow, onupdate=datetime.utcnow
    )

    user: Mapped["User"] = relationship(back_populates="albums", foreign_keys=[user_id])
    photos: Mapped[list["Photo"]] = relationship(back_populates="album", cascade="all, delete-orphan")
    visitor_stars: Mapped[list["VisitorStar"]] = relationship(
        back_populates="album", cascade="all, delete-orphan"
    )
    voice_messages: Mapped[list["VoiceMessage"]] = relationship(
        back_populates="album", cascade="all, delete-orphan"
    )


class Photo(Base):
    __tablename__ = "photos"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=new_uuid)
    album_id: Mapped[uuid.UUID] = mapped_column(Uuid, ForeignKey("albums.id", ondelete="CASCADE"))
    original_url: Mapped[str] = mapped_column(Text)
    display_url: Mapped[str] = mapped_column(Text)
    caption: Mapped[str | None] = mapped_column(String(200), nullable=True)
    order_index: Mapped[int] = mapped_column(Integer)
    width: Mapped[int | None] = mapped_column(Integer, nullable=True)
    height: Mapped[int | None] = mapped_column(Integer, nullable=True)
    taken_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    camera_model: Mapped[str | None] = mapped_column(String(120), nullable=True)
    content_hash: Mapped[str | None] = mapped_column(String(64), nullable=True, index=True)
    uploaded_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=datetime.utcnow, onupdate=datetime.utcnow
    )

    album: Mapped["Album"] = relationship(back_populates="photos")
    ratings: Mapped[list["PhotoRating"]] = relationship(
        back_populates="photo", cascade="all, delete-orphan"
    )


class PhotoRating(Base):
    __tablename__ = "photo_ratings"
    __table_args__ = (
        UniqueConstraint("photo_id", "user_id", name="uq_photo_rating_user"),
        UniqueConstraint("photo_id", "visitor_key", name="uq_photo_rating_visitor"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=new_uuid)
    photo_id: Mapped[uuid.UUID] = mapped_column(Uuid, ForeignKey("photos.id", ondelete="CASCADE"), index=True)
    user_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid, ForeignKey("users.id", ondelete="CASCADE"), nullable=True, index=True
    )
    visitor_key: Mapped[str | None] = mapped_column(String(64), nullable=True, index=True)
    score: Mapped[int] = mapped_column(Integer)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=datetime.utcnow, onupdate=datetime.utcnow
    )

    photo: Mapped["Photo"] = relationship(back_populates="ratings")


class VisitorStar(Base):
    __tablename__ = "visitor_stars"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=new_uuid)
    album_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("albums.id", ondelete="CASCADE"), index=True
    )
    visitor_key: Mapped[str] = mapped_column(String(64), index=True)
    visitor_name: Mapped[str | None] = mapped_column(String(50), nullable=True)
    blessing: Mapped[str | None] = mapped_column(String(200), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow)

    album: Mapped["Album"] = relationship(back_populates="visitor_stars")


class Subscription(Base):
    __tablename__ = "subscriptions"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=new_uuid)
    user_id: Mapped[uuid.UUID] = mapped_column(Uuid, ForeignKey("users.id", ondelete="CASCADE"))
    plan_type: Mapped[str] = mapped_column(String(10))
    amount: Mapped[float] = mapped_column(Numeric(10, 2))
    paid_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    expired_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class VoiceMessage(Base):
    __tablename__ = "voice_messages"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=new_uuid)
    album_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("albums.id", ondelete="CASCADE"), index=True
    )
    sender_user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    audio_url: Mapped[str] = mapped_column(Text)
    duration_seconds: Mapped[float] = mapped_column(Numeric(5, 2))
    orbit_angle: Mapped[float] = mapped_column(Numeric(8, 5), default=0)
    listened_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow)

    album: Mapped["Album"] = relationship(back_populates="voice_messages")
    sender: Mapped["User"] = relationship(foreign_keys=[sender_user_id])


class TimeCapsule(Base):
    __tablename__ = "time_capsules"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=new_uuid)
    user_id: Mapped[uuid.UUID] = mapped_column(Uuid, ForeignKey("users.id", ondelete="CASCADE"), index=True)
    title: Mapped[str] = mapped_column(String(100))
    body: Mapped[str | None] = mapped_column(Text, nullable=True)
    album_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid, ForeignKey("albums.id", ondelete="SET NULL"), nullable=True
    )
    photo_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid, ForeignKey("photos.id", ondelete="SET NULL"), nullable=True
    )
    image_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    unlock_years: Mapped[int] = mapped_column(Integer)
    unlock_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
    status: Mapped[str] = mapped_column(String(20), default="sealed", index=True)
    notified_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    opened_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=datetime.utcnow, onupdate=datetime.utcnow
    )


class GalaxyWish(Base):
    __tablename__ = "galaxy_wishes"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=new_uuid)
    user_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True
    )
    visitor_key: Mapped[str | None] = mapped_column(String(64), nullable=True, index=True)
    nickname: Mapped[str] = mapped_column(String(50))
    wish_text: Mapped[str] = mapped_column(String(100))
    trail_start_x: Mapped[float | None] = mapped_column(nullable=True)
    trail_start_y: Mapped[float | None] = mapped_column(nullable=True)
    trail_start_z: Mapped[float | None] = mapped_column(nullable=True)
    trail_end_x: Mapped[float | None] = mapped_column(nullable=True)
    trail_end_y: Mapped[float | None] = mapped_column(nullable=True)
    trail_end_z: Mapped[float | None] = mapped_column(nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow)


class DiaryEntry(Base):
    __tablename__ = "diary_entries"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=new_uuid)
    user_id: Mapped[uuid.UUID] = mapped_column(Uuid, ForeignKey("users.id", ondelete="CASCADE"), index=True)
    album_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid, ForeignKey("albums.id", ondelete="SET NULL"), nullable=True, index=True
    )
    photo_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid, ForeignKey("photos.id", ondelete="SET NULL"), nullable=True
    )
    title: Mapped[str] = mapped_column(String(100))
    title_en: Mapped[str | None] = mapped_column(String(100), nullable=True)
    body: Mapped[str | None] = mapped_column(Text, nullable=True)
    body_en: Mapped[str | None] = mapped_column(Text, nullable=True)
    event_date: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    image_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=datetime.utcnow, onupdate=datetime.utcnow
    )


class MosaicCell(Base):
    __tablename__ = "mosaic_cells"
    __table_args__ = (
        UniqueConstraint("album_id", "cell_index", name="uq_mosaic_album_cell"),
        UniqueConstraint("album_id", "photo_id", name="uq_mosaic_album_photo"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=new_uuid)
    album_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("albums.id", ondelete="CASCADE"), index=True
    )
    cell_index: Mapped[int] = mapped_column(Integer)
    row: Mapped[int] = mapped_column(Integer)
    col: Mapped[int] = mapped_column(Integer)
    r: Mapped[int] = mapped_column(Integer)
    g: Mapped[int] = mapped_column(Integer)
    b: Mapped[int] = mapped_column(Integer)
    photo_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("photos.id", ondelete="CASCADE"), index=True
    )
    user_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    nickname: Mapped[str | None] = mapped_column(String(50), nullable=True)
    placed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow)


class StarCompanion(Base):
    """Daily couple activity tracker — warmth grows when both partners interact."""

    __tablename__ = "star_companions"

    album_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("albums.id", ondelete="CASCADE"), primary_key=True
    )
    warmth: Mapped[int] = mapped_column(Integer, default=10)
    streak_days: Mapped[int] = mapped_column(Integer, default=0)
    last_bond_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    activity_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    today_open_owner: Mapped[bool] = mapped_column(Boolean, default=False)
    today_open_partner: Mapped[bool] = mapped_column(Boolean, default=False)
    today_listen_owner: Mapped[bool] = mapped_column(Boolean, default=False)
    today_listen_partner: Mapped[bool] = mapped_column(Boolean, default=False)
    today_pages_owner: Mapped[bool] = mapped_column(Boolean, default=False)
    today_pages_partner: Mapped[bool] = mapped_column(Boolean, default=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=datetime.utcnow, onupdate=datetime.utcnow
    )
