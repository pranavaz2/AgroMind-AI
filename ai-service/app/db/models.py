import uuid
from datetime import datetime
from decimal import Decimal

from sqlalchemy import (
    Boolean, Column, DateTime, Enum, ForeignKey,
    JSON, Numeric, String, Text, UniqueConstraint, text
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from app.db.session import Base


def now():
    return datetime.utcnow()


class User(Base):
    __tablename__ = "users"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    full_name = Column(String, nullable=False)
    email = Column(String, unique=True, nullable=False)
    password_hash = Column(String, nullable=False)
    role = Column(Enum("FARMER", "AGRONOMIST", "ADMIN", name="UserRole"), default="FARMER")
    status = Column(Enum("ACTIVE", "SUSPENDED", "DELETED", name="UserStatus"), default="ACTIVE")
    phone_number = Column(String, nullable=True)
    email_verified_at = Column(DateTime, nullable=True)
    last_login_at = Column(DateTime, nullable=True)
    location = Column(String, nullable=True)
    language = Column(Enum("ENGLISH", "HINDI", "MARATHI", "TELUGU", "TAMIL", "KANNADA", name="Language"), default="ENGLISH")
    created_at = Column(DateTime, default=now)
    updated_at = Column(DateTime, default=now, onupdate=now)

    farms = relationship("Farm", back_populates="owner", cascade="all, delete-orphan")
    crop_scans = relationship("CropScan", back_populates="user", cascade="all, delete-orphan")
    notification_tokens = relationship("NotificationToken", back_populates="user", cascade="all, delete-orphan")
    notifications = relationship("Notification", back_populates="user", cascade="all, delete-orphan")
    reminders = relationship("FarmingReminder", back_populates="user", cascade="all, delete-orphan")
    community_posts = relationship("CommunityPost", back_populates="author", cascade="all, delete-orphan")
    community_comments = relationship("CommunityComment", back_populates="author", cascade="all, delete-orphan")
    community_likes = relationship("CommunityLike", back_populates="user", cascade="all, delete-orphan")
    assistant_conversations = relationship("AssistantConversation", back_populates="user", cascade="all, delete-orphan")
    feedbacks = relationship("Feedback", back_populates="user", cascade="all, delete-orphan")


class Farm(Base):
    __tablename__ = "farms"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String, nullable=False)
    location = Column(String, nullable=True)
    size = Column(Numeric(10, 2), nullable=True)
    unit = Column(Enum("ACRE", "HECTARE", name="FarmUnit"), default="ACRE")
    owner_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    created_at = Column(DateTime, default=now)
    updated_at = Column(DateTime, default=now, onupdate=now)

    owner = relationship("User", back_populates="farms")
    crop_scans = relationship("CropScan", back_populates="farm")


class CropScan(Base):
    __tablename__ = "crop_scans"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    crop_name = Column(String, nullable=False)
    image_url = Column(String, nullable=True)
    ai_summary = Column(Text, nullable=True)
    status = Column(Enum("PENDING", "COMPLETED", "FAILED", name="CropScanStatus"), default="PENDING")
    confidence = Column(Numeric(5, 2), nullable=True)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    farm_id = Column(UUID(as_uuid=True), ForeignKey("farms.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime, default=now)
    updated_at = Column(DateTime, default=now, onupdate=now)

    user = relationship("User", back_populates="crop_scans")
    farm = relationship("Farm", back_populates="crop_scans")


class AssistantConversation(Base):
    __tablename__ = "assistant_conversations"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    title = Column(String, default="Farming chat")
    memory_summary = Column(Text, nullable=True)
    last_message_at = Column(DateTime, default=now)
    created_at = Column(DateTime, default=now)
    updated_at = Column(DateTime, default=now, onupdate=now)

    user = relationship("User", back_populates="assistant_conversations")
    messages = relationship("AssistantMessage", back_populates="conversation", cascade="all, delete-orphan")


class AssistantMessage(Base):
    __tablename__ = "assistant_messages"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    conversation_id = Column(UUID(as_uuid=True), ForeignKey("assistant_conversations.id", ondelete="CASCADE"), nullable=False)
    role = Column(Enum("USER", "ASSISTANT", name="ChatRole"), nullable=False)
    content = Column(Text, nullable=False)
    msg_metadata = Column("metadata", JSON, nullable=True)
    created_at = Column(DateTime, default=now)

    conversation = relationship("AssistantConversation", back_populates="messages")


class CommunityPost(Base):
    __tablename__ = "community_posts"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    author_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    type = Column(Enum("POST", "QUESTION", name="CommunityPostType"), default="POST")
    title = Column(String, nullable=True)
    body = Column(Text, nullable=False)
    image_url = Column(String, nullable=True)
    image_public_id = Column(String, nullable=True)
    crop_name = Column(String, nullable=True)
    location = Column(String, nullable=True)
    is_resolved = Column(Boolean, default=False)
    created_at = Column(DateTime, default=now)
    updated_at = Column(DateTime, default=now, onupdate=now)

    author = relationship("User", back_populates="community_posts")
    comments = relationship("CommunityComment", back_populates="post", cascade="all, delete-orphan")
    likes = relationship("CommunityLike", back_populates="post", cascade="all, delete-orphan")


class CommunityComment(Base):
    __tablename__ = "community_comments"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    post_id = Column(UUID(as_uuid=True), ForeignKey("community_posts.id", ondelete="CASCADE"), nullable=False)
    author_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    body = Column(Text, nullable=False)
    created_at = Column(DateTime, default=now)
    updated_at = Column(DateTime, default=now, onupdate=now)

    post = relationship("CommunityPost", back_populates="comments")
    author = relationship("User", back_populates="community_comments")


class CommunityLike(Base):
    __tablename__ = "community_likes"
    __table_args__ = (UniqueConstraint("post_id", "user_id"),)

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    post_id = Column(UUID(as_uuid=True), ForeignKey("community_posts.id", ondelete="CASCADE"), nullable=False)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    created_at = Column(DateTime, default=now)

    post = relationship("CommunityPost", back_populates="likes")
    user = relationship("User", back_populates="community_likes")


class NotificationToken(Base):
    __tablename__ = "notification_tokens"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    token = Column(String, unique=True, nullable=False)
    platform = Column(String, nullable=True)
    device_name = Column(String, nullable=True)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    last_used_at = Column(DateTime, default=now)
    created_at = Column(DateTime, default=now)
    updated_at = Column(DateTime, default=now, onupdate=now)

    user = relationship("User", back_populates="notification_tokens")


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    type = Column(Enum("WEATHER_ALERT", "DISEASE_ALERT", "FARMING_REMINDER", "SCAN_COMPLETION", name="NotificationType"), nullable=False)
    title = Column(String, nullable=False)
    body = Column(String, nullable=False)
    data = Column(JSON, nullable=True)
    sent_at = Column(DateTime, default=now)
    read_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=now)

    user = relationship("User", back_populates="notifications")


class FarmingReminder(Base):
    __tablename__ = "farming_reminders"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    title = Column(String, nullable=False)
    body = Column(String, nullable=False)
    type = Column(Enum("WEATHER_ALERT", "DISEASE_ALERT", "FARMING_REMINDER", "SCAN_COMPLETION", name="NotificationType"), default="FARMING_REMINDER")
    scheduled_for = Column(DateTime, nullable=False)
    is_recurring = Column(Boolean, default=False)
    recurrence_rule = Column(String, nullable=True)
    last_sent_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=now)
    updated_at = Column(DateTime, default=now, onupdate=now)

    user = relationship("User", back_populates="reminders")


class Feedback(Base):
    __tablename__ = "feedback"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    rating = Column(Numeric(2, 1), nullable=False)
    category = Column(String, nullable=False)
    subject = Column(String, nullable=False)
    description = Column(Text, nullable=False)
    created_at = Column(DateTime, default=now)

    user = relationship("User", back_populates="feedbacks")


class PasswordResetToken(Base):
    """
    Stores hashed OTPs for the forgot-password flow.
    Each token is single-use and expires after 15 minutes.
    """
    __tablename__ = "password_reset_tokens"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    token_hash = Column(String, nullable=False)       # SHA-256 hash of the 6-digit OTP
    expires_at = Column(DateTime, nullable=False)
    used = Column(Boolean, default=False)
    created_at = Column(DateTime, default=now)
