from datetime import date, datetime
from uuid import UUID

from typing import Literal

from pydantic import BaseModel, EmailStr, Field


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)
    nickname: str | None = None


class LoginRequest(BaseModel):
    account: str
    password: str


class UserOut(BaseModel):
    id: UUID
    username: str | None
    email: str | None
    nickname: str | None
    birthday: date | None = None
    role: str
    is_paid: bool

    model_config = {"from_attributes": True}


class ProfileUpdate(BaseModel):
    nickname: str | None = Field(default=None, max_length=100)
    birthday: date | None = None


class AuthResponse(BaseModel):
    token: str
    refresh_token: str
    user: UserOut


class RefreshRequest(BaseModel):
    refresh_token: str


class AlbumCreate(BaseModel):
    name: str = Field(min_length=1, max_length=50)
    star_sentence: str | None = Field(default=None, max_length=200)
    is_public: bool = False


class AlbumUpdate(BaseModel):
    name: str | None = Field(default=None, max_length=50)
    star_sentence: str | None = Field(default=None, max_length=200)
    star_sentence_en: str | None = Field(default=None, max_length=200)
    cover_photo_url: str | None = None
    theme_type: str | None = None
    bgm_url: str | None = None
    is_public: bool | None = None
    anniversary_date: date | None = None
    meeting_location: str | None = Field(default=None, max_length=100)
    mosaic_enabled: bool | None = None


class AlbumSummary(BaseModel):
    id: UUID
    name: str
    cover_photo_url: str | None
    preview_photo_url: str | None = None
    star_sentence: str | None
    share_id: str
    photo_count: int
    created_at: datetime
    is_partner: bool = False

    model_config = {"from_attributes": True}


class AlbumListResponse(BaseModel):
    albums: list[AlbumSummary]
    total: int
    has_more: bool


class AlbumTrashSummary(BaseModel):
    id: UUID
    name: str
    cover_photo_url: str | None
    photo_count: int
    deleted_at: datetime
    days_until_purge: int

    model_config = {"from_attributes": True}


class AlbumPermanentDelete(BaseModel):
    confirm_name: str = Field(min_length=1, max_length=50)


class AlbumDetail(BaseModel):
    id: UUID
    name: str
    star_sentence: str | None
    star_sentence_en: str | None = None
    share_id: str
    theme_type: str
    bgm_url: str | None
    is_public: bool
    cover_photo_url: str | None
    partner_user_id: UUID | None
    partner_nickname: str | None = None
    invite_code: str | None = None
    is_owner: bool = True
    anniversary_date: date | None = None
    partner_birthday: date | None = None
    meeting_location: str | None = None
    has_constellation: bool = False
    mosaic_enabled: bool = False
    mosaic_closed_at: datetime | None = None
    mosaic_image_url: str | None = None
    mosaic_fill_ratio: float = 0

    model_config = {"from_attributes": True}


class ConstellationStarOut(BaseModel):
    id: str
    role: str
    label: str
    sign: str | None = None
    sign_label: str
    x: float
    y: float
    z: float
    story: str


class ConstellationOut(BaseModel):
    title: str
    stars: list[ConstellationStarOut]
    edges: list[list[int]]
    generated_at: str
    llm_enhanced: bool = False


class PartnerJoinRequest(BaseModel):
    invite_code: str = Field(min_length=6, max_length=8)


class PartnerBindRequest(BaseModel):
    email: EmailStr


class PhotoUpdate(BaseModel):
    caption: str | None = Field(default=None, max_length=200)


class PhotoBatchDelete(BaseModel):
    photo_ids: list[UUID]


class PhotoBatchCaption(BaseModel):
    photo_ids: list[UUID]
    caption: str = Field(max_length=200)


class PhotoRateRequest(BaseModel):
    score: int = Field(ge=1, le=5)
    visitor_key: str | None = Field(default=None, max_length=64)


class PhotoOut(BaseModel):
    id: UUID
    display_url: str
    thumb_url: str | None = None
    original_url: str
    caption: str | None
    order_index: int
    taken_at: datetime | None = None
    camera_model: str | None = None
    stardust_score: float | None = None
    rating_count: int = 0
    my_rating: int | None = None

    model_config = {"from_attributes": True}


class FeaturedPhotoOut(BaseModel):
    id: UUID
    display_url: str
    thumb_url: str | None = None
    caption: str | None
    stardust_score: float
    rating_count: int


class StardustLeaderboardEntry(BaseModel):
    rank: int
    id: UUID
    display_url: str
    thumb_url: str | None = None
    caption: str | None
    stardust_score: float
    rating_count: int


class StardustLeaderboardOut(BaseModel):
    today_star: FeaturedPhotoOut | None = None
    leaderboard: list[StardustLeaderboardEntry]


class ReorderRequest(BaseModel):
    album_id: UUID
    photo_ids: list[UUID]


class ShareAlbumOut(BaseModel):
    name: str
    star_sentence: str | None
    cover_photo_url: str | None
    theme_type: str
    bgm_url: str | None
    view_count: int
    has_constellation: bool = False
    mosaic_enabled: bool = False
    share_id: str | None = None


class MosaicCellOut(BaseModel):
    id: str
    cell_index: int
    row: int
    col: int
    r: int
    g: int
    b: int
    photo_id: str
    nickname: str | None = None
    placed_at: str


class MosaicSessionOut(BaseModel):
    album_id: str
    enabled: bool
    open: bool
    closed_at: str | None = None
    grid_size: int
    cell_count: int
    filled_count: int
    fill_ratio: float
    image_url: str | None = None
    cells: list[MosaicCellOut]


class MosaicPlaceRequest(BaseModel):
    photo_id: UUID
    r: int | None = Field(default=None, ge=0, le=255)
    g: int | None = Field(default=None, ge=0, le=255)
    b: int | None = Field(default=None, ge=0, le=255)


class MosaicSettingsUpdate(BaseModel):
    enabled: bool | None = None
    close: bool | None = None


class SharePhotoOut(BaseModel):
    id: UUID
    display_url: str
    caption: str | None
    stardust_score: float | None = None
    rating_count: int = 0
    my_rating: int | None = None

    model_config = {"from_attributes": True}


class VisitorStarCreate(BaseModel):
    visitor_key: str = Field(min_length=8, max_length=64)
    visitor_name: str | None = Field(default=None, max_length=50)
    blessing: str | None = Field(default=None, max_length=200)


class VisitorStarOut(BaseModel):
    id: UUID
    visitor_name: str | None
    blessing: str | None
    created_at: datetime

    model_config = {"from_attributes": True}


class VisitorStarStatusOut(BaseModel):
    total: int
    has_marked: bool


class DiaryEntryCreate(BaseModel):
    title: str = Field(min_length=1, max_length=100)
    title_en: str | None = Field(default=None, max_length=100)
    body: str | None = Field(default=None, max_length=2000)
    body_en: str | None = Field(default=None, max_length=2000)
    event_date: datetime
    album_id: UUID | None = None
    photo_id: UUID | None = None
    image_url: str | None = None


class DiaryEntryUpdate(BaseModel):
    title: str | None = Field(default=None, max_length=100)
    title_en: str | None = Field(default=None, max_length=100)
    body: str | None = Field(default=None, max_length=2000)
    body_en: str | None = Field(default=None, max_length=2000)
    event_date: datetime | None = None
    album_id: UUID | None = None
    photo_id: UUID | None = None
    image_url: str | None = None


class GalaxyCoordinates(BaseModel):
    x: float
    y: float
    z: float


class GalaxyPlanetOut(BaseModel):
    id: str
    name: str
    star_sentence: str
    activity_level: float
    coordinates: GalaxyCoordinates
    color: str
    last_active_at: str
    partner_id: str | None = None
    shared_album_count: int = 0
    share_id: str | None = None
    entity_type: str = "album"
    mosaic_enabled: bool = False
    mosaic_fill_ratio: float = 0
    mosaic_image_url: str | None = None


class GalaxyLinkOut(BaseModel):
    source: str
    target: str


class GalaxyResponse(BaseModel):
    planets: list[GalaxyPlanetOut]
    links: list[GalaxyLinkOut]


class GalaxyWishTrail(BaseModel):
    start_x: float
    start_y: float
    start_z: float
    end_x: float
    end_y: float
    end_z: float


class GalaxyWishCreate(BaseModel):
    wish_text: str = Field(min_length=1, max_length=100)
    nickname: str | None = Field(default=None, max_length=50)
    visitor_key: str | None = Field(default=None, max_length=64)
    trail: GalaxyWishTrail | None = None


class GalaxyWishOut(BaseModel):
    id: UUID
    nickname: str
    wish_text: str
    created_at: datetime
    trail: GalaxyWishTrail | None = None

    model_config = {"from_attributes": True}


class VoiceMessageOut(BaseModel):
    id: UUID
    album_id: UUID
    sender_user_id: UUID
    sender_nickname: str | None = None
    audio_url: str
    duration_seconds: float
    orbit_angle: float
    is_mine: bool = False
    listened_at: datetime | None = None
    created_at: datetime

    model_config = {"from_attributes": True}


class VoiceMessageListResponse(BaseModel):
    messages: list[VoiceMessageOut]


class DiaryEntryOut(BaseModel):
    id: UUID
    title: str
    title_en: str | None
    body: str | None
    body_en: str | None
    event_date: datetime
    album_id: UUID | None
    photo_id: UUID | None
    photo_display_url: str | None = None
    image_url: str | None
    created_at: datetime

    model_config = {"from_attributes": True}


class TimeCapsuleCreate(BaseModel):
    title: str = Field(min_length=1, max_length=100)
    body: str | None = Field(default=None, max_length=5000)
    unlock_years: int = Field(ge=1, le=5)
    album_id: UUID | None = None
    photo_id: UUID | None = None
    image_url: str | None = None


class TimeCapsuleOut(BaseModel):
    id: UUID
    title: str
    body: str | None = None
    unlock_years: int
    unlock_at: datetime
    status: str
    album_id: UUID | None
    photo_id: UUID | None
    photo_display_url: str | None = None
    image_url: str | None
    notified_at: datetime | None = None
    opened_at: datetime | None = None
    created_at: datetime

    model_config = {"from_attributes": True}


class TimeCapsuleSummary(BaseModel):
    total: int
    sealed: int
    ready: int
    opened: int


class StarCompanionOut(BaseModel):
    album_id: UUID
    warmth: int
    streak_days: int
    today_open_both: bool
    today_listen_both: bool
    today_pages_both: bool
    my_open: bool
    my_listen: bool
    my_pages: bool
    partner_open: bool
    partner_listen: bool
    partner_pages: bool


class StarCompanionActivity(BaseModel):
    activity: Literal["open", "listen", "pages"]
