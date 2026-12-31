import json
from datetime import datetime
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship
from sqlalchemy import ForeignKey, Integer, Float, String, Boolean, DateTime, Text, JSON, Enum as SAEnum, UniqueConstraint
import enum

from config import settings


engine = create_async_engine(settings.DATABASE_URL, echo=False)
async_session = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    phone: Mapped[str | None] = mapped_column(String(20), nullable=True)
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    is_verified: Mapped[bool] = mapped_column(Boolean, default=False)
    otp_code: Mapped[str | None] = mapped_column(String(6), nullable=True)
    otp_expires_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    
    achievements = relationship("UserAchievement", backref="user", cascade="all, delete-orphan")


class UserSession(Base):
    __tablename__ = "user_sessions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("users.id"), nullable=True, index=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    ended_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)

    posture_records = relationship("PostureRecord", back_populates="session", cascade="all, delete-orphan")
    blink_records = relationship("EyeBlinkRecord", back_populates="session", cascade="all, delete-orphan")
    risk_records = relationship("DiseaseRiskRecord", back_populates="session", cascade="all, delete-orphan")
    score_aggregates = relationship("ScoreAggregate", back_populates="session", cascade="all, delete-orphan")


class PostureRecord(Base):
    __tablename__ = "posture_records"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    session_id: Mapped[int] = mapped_column(Integer, ForeignKey("user_sessions.id"))
    timestamp: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    neck_angle: Mapped[float] = mapped_column(Float)
    shoulder_angle: Mapped[float] = mapped_column(Float)
    spine_angle: Mapped[float] = mapped_column(Float)
    overall_posture_score: Mapped[float] = mapped_column(Float)
    is_good_posture: Mapped[bool] = mapped_column(Boolean)

    session = relationship("UserSession", back_populates="posture_records")


class EyeBlinkRecord(Base):
    __tablename__ = "eye_blink_records"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    session_id: Mapped[int] = mapped_column(Integer, ForeignKey("user_sessions.id"))
    timestamp: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    ear_value: Mapped[float] = mapped_column(Float)
    is_blink: Mapped[bool] = mapped_column(Boolean)
    blink_rate: Mapped[float] = mapped_column(Float)

    session = relationship("UserSession", back_populates="blink_records")


class DiseaseRiskRecord(Base):
    __tablename__ = "disease_risk_records"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    session_id: Mapped[int] = mapped_column(Integer, ForeignKey("user_sessions.id"))
    timestamp: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    risk_scores: Mapped[str] = mapped_column(Text)
    overall_risk_score: Mapped[float] = mapped_column(Float)

    session = relationship("UserSession", back_populates="risk_records")

    def get_risk_scores_dict(self):
        return json.loads(self.risk_scores)

    def set_risk_scores_dict(self, data: dict):
        self.risk_scores = json.dumps(data)


class ScoreAggregate(Base):
    __tablename__ = "score_aggregates"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    session_id: Mapped[int] = mapped_column(Integer, ForeignKey("user_sessions.id"))
    timestamp: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    overall_score: Mapped[float] = mapped_column(Float)
    posture_score: Mapped[float] = mapped_column(Float)
    eye_blink_score: Mapped[float] = mapped_column(Float)
    disease_risk_score: Mapped[float] = mapped_column(Float)
    session_duration_minutes: Mapped[float] = mapped_column(Float)

    session = relationship("UserSession", back_populates="score_aggregates")


class UserAchievement(Base):
    __tablename__ = "user_achievements"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id"))
    badge_id: Mapped[str] = mapped_column(String(50), nullable=False)
    earned_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)


class PrivacySettings(Base):
    __tablename__ = "privacy_settings"

    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id"), primary_key=True)
    store_history: Mapped[bool] = mapped_column(Boolean, default=True)
    allow_ai_processing: Mapped[bool] = mapped_column(Boolean, default=True)
    data_retention_days: Mapped[int] = mapped_column(Integer, default=90)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.utcnow, onupdate=datetime.utcnow
    )


class Appointment(Base):
    __tablename__ = "appointments"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id"), index=True)
    place_id: Mapped[str] = mapped_column(String(128), nullable=False)
    place_name: Mapped[str] = mapped_column(String(255), nullable=False)
    place_kind: Mapped[str] = mapped_column(String(32), default="clinic")
    place_address: Mapped[str | None] = mapped_column(String(500), nullable=True)
    place_phone: Mapped[str | None] = mapped_column(String(64), nullable=True)
    place_lat: Mapped[float] = mapped_column(Float)
    place_lon: Mapped[float] = mapped_column(Float)
    appointment_date: Mapped[str] = mapped_column(String(10), nullable=False)
    appointment_time: Mapped[str] = mapped_column(String(5), nullable=False)
    reason: Mapped[str] = mapped_column(String(100), nullable=False)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    status: Mapped[str] = mapped_column(String(20), default="pending", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)


class SavedCareProvider(Base):
    __tablename__ = "saved_care_providers"
    __table_args__ = (
        UniqueConstraint("user_id", "place_id", name="uq_saved_care_providers_user_place"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id"), index=True)
    place_id: Mapped[str] = mapped_column(String(128), nullable=False)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    kind: Mapped[str] = mapped_column(String(32), default="clinic", nullable=False)
    specialty: Mapped[str | None] = mapped_column(String(255), nullable=True)
    address: Mapped[str | None] = mapped_column(String(500), nullable=True)
    phone: Mapped[str | None] = mapped_column(String(64), nullable=True)
    website: Mapped[str | None] = mapped_column(String(500), nullable=True)
    opening_hours: Mapped[str | None] = mapped_column(String(255), nullable=True)
    emergency: Mapped[bool] = mapped_column(Boolean, default=False)
    operator: Mapped[str | None] = mapped_column(String(255), nullable=True)
    lat: Mapped[float] = mapped_column(Float, nullable=False)
    lon: Mapped[float] = mapped_column(Float, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)


class EmergencyCard(Base):
    __tablename__ = "emergency_cards"

    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id"), primary_key=True)
    full_name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    blood_group: Mapped[str | None] = mapped_column(String(16), nullable=True)
    date_of_birth: Mapped[str | None] = mapped_column(String(10), nullable=True)
    allergies: Mapped[str | None] = mapped_column(Text, nullable=True)
    medical_conditions: Mapped[str | None] = mapped_column(Text, nullable=True)
    medications: Mapped[str | None] = mapped_column(Text, nullable=True)
    emergency_contacts: Mapped[str] = mapped_column(Text, default="[]", nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.utcnow, onupdate=datetime.utcnow
    )


async def init_db():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        if settings.DATABASE_URL.startswith("sqlite"):
            columns = await conn.exec_driver_sql("PRAGMA table_info(user_sessions)")
            column_names = {row[1] for row in columns.fetchall()}
            if "user_id" not in column_names:
                await conn.exec_driver_sql(
                    "ALTER TABLE user_sessions ADD COLUMN user_id INTEGER REFERENCES users(id)"
                )
            await conn.exec_driver_sql(
                "CREATE INDEX IF NOT EXISTS ix_user_sessions_user_id ON user_sessions (user_id)"
            )


async def get_session() -> AsyncSession:
    async with async_session() as session:
        try:
            yield session
        finally:
            await session.close()
