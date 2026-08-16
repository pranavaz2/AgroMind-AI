import psycopg2
from dotenv import load_dotenv
import os

load_dotenv()


# ── DATABASE CONNECTION ────────────────────────────────────────────────
def db_con():
    return psycopg2.connect(os.getenv("DATABASE_URL"))


# ── CREATE ALL TABLES ─────────────────────────────────────────────────
def init_db():
    try:
        conn = db_con()
        cur = conn.cursor()

        # ── EXTENSION ──────────────────────────────────────────────────
        # pgcrypto is REQUIRED for gen_random_uuid().
        # Without this, every INSERT fails with "function gen_random_uuid() does not exist"
        cur.execute('CREATE EXTENSION IF NOT EXISTS "pgcrypto";')

        # ── ENUMS ──────────────────────────────────────────────────────
        cur.execute("""
            DO $$ BEGIN
                CREATE TYPE "UserRole" AS ENUM ('FARMER', 'AGRONOMIST', 'ADMIN');
            EXCEPTION WHEN duplicate_object THEN NULL; END $$;
        """)

        cur.execute("""
            DO $$ BEGIN
                CREATE TYPE "UserStatus" AS ENUM ('ACTIVE', 'SUSPENDED', 'DELETED');
            EXCEPTION WHEN duplicate_object THEN NULL; END $$;
        """)

        cur.execute("""
            DO $$ BEGIN
                CREATE TYPE "Language" AS ENUM ('ENGLISH', 'HINDI', 'MARATHI', 'TELUGU', 'TAMIL', 'KANNADA');
            EXCEPTION WHEN duplicate_object THEN NULL; END $$;
        """)

        cur.execute("""
            DO $$ BEGIN
                CREATE TYPE "FarmUnit" AS ENUM ('ACRE', 'HECTARE');
            EXCEPTION WHEN duplicate_object THEN NULL; END $$;
        """)

        cur.execute("""
            DO $$ BEGIN
                CREATE TYPE "CropScanStatus" AS ENUM ('PENDING', 'COMPLETED', 'FAILED');
            EXCEPTION WHEN duplicate_object THEN NULL; END $$;
        """)

        cur.execute("""
            DO $$ BEGIN
                CREATE TYPE "NotificationType" AS ENUM ('WEATHER_ALERT', 'DISEASE_ALERT', 'FARMING_REMINDER', 'SCAN_COMPLETION');
            EXCEPTION WHEN duplicate_object THEN NULL; END $$;
        """)

        cur.execute("""
            DO $$ BEGIN
                CREATE TYPE "CommunityPostType" AS ENUM ('POST', 'QUESTION');
            EXCEPTION WHEN duplicate_object THEN NULL; END $$;
        """)

        cur.execute("""
            DO $$ BEGIN
                CREATE TYPE "ChatRole" AS ENUM ('USER', 'ASSISTANT');
            EXCEPTION WHEN duplicate_object THEN NULL; END $$;
        """)

        # ── USERS ──────────────────────────────────────────────────────
        cur.execute("""
            CREATE TABLE IF NOT EXISTS users (
                id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                full_name         VARCHAR NOT NULL,
                email             VARCHAR UNIQUE NOT NULL,
                password_hash     VARCHAR NOT NULL,
                role              "UserRole"   DEFAULT 'FARMER',
                status            "UserStatus" DEFAULT 'ACTIVE',
                phone_number      VARCHAR,
                email_verified_at TIMESTAMP,
                last_login_at     TIMESTAMP,
                location          VARCHAR,
                language          "Language"   DEFAULT 'ENGLISH',
                created_at        TIMESTAMP DEFAULT NOW(),
                updated_at        TIMESTAMP DEFAULT NOW()
            )
        """)

        # ── FARMS ──────────────────────────────────────────────────────
        cur.execute("""
            CREATE TABLE IF NOT EXISTS farms (
                id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                name       VARCHAR NOT NULL,
                location   VARCHAR,
                size       NUMERIC(10, 2),
                unit       "FarmUnit" DEFAULT 'ACRE',
                owner_id   UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                created_at TIMESTAMP DEFAULT NOW(),
                updated_at TIMESTAMP DEFAULT NOW()
            )
        """)

        # ── CROP SCANS ─────────────────────────────────────────────────
        cur.execute("""
            CREATE TABLE IF NOT EXISTS crop_scans (
                id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                crop_name  VARCHAR NOT NULL,
                image_url  VARCHAR,
                ai_summary TEXT,
                status     "CropScanStatus" DEFAULT 'PENDING',
                confidence NUMERIC(5, 2),
                user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                farm_id    UUID REFERENCES farms(id) ON DELETE SET NULL,
                created_at TIMESTAMP DEFAULT NOW(),
                updated_at TIMESTAMP DEFAULT NOW()
            )
        """)

        # ── ASSISTANT CONVERSATIONS ────────────────────────────────────
        cur.execute("""
            CREATE TABLE IF NOT EXISTS assistant_conversations (
                id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                title           VARCHAR DEFAULT 'Farming chat',
                memory_summary  TEXT,
                last_message_at TIMESTAMP DEFAULT NOW(),
                created_at      TIMESTAMP DEFAULT NOW(),
                updated_at      TIMESTAMP DEFAULT NOW()
            )
        """)

        # ── ASSISTANT MESSAGES ─────────────────────────────────────────
        cur.execute("""
            CREATE TABLE IF NOT EXISTS assistant_messages (
                id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                conversation_id UUID NOT NULL REFERENCES assistant_conversations(id) ON DELETE CASCADE,
                role            "ChatRole" NOT NULL,
                content         TEXT NOT NULL,
                metadata        JSONB,
                created_at      TIMESTAMP DEFAULT NOW()
            )
        """)

        # ── COMMUNITY POSTS ────────────────────────────────────────────
        cur.execute("""
            CREATE TABLE IF NOT EXISTS community_posts (
                id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                author_id        UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                type             "CommunityPostType" DEFAULT 'POST',
                title            VARCHAR,
                body             TEXT NOT NULL,
                image_url        VARCHAR,
                image_public_id  VARCHAR,
                crop_name        VARCHAR,
                location         VARCHAR,
                is_resolved      BOOLEAN DEFAULT FALSE,
                created_at       TIMESTAMP DEFAULT NOW(),
                updated_at       TIMESTAMP DEFAULT NOW()
            )
        """)

        # ── COMMUNITY COMMENTS ─────────────────────────────────────────
        cur.execute("""
            CREATE TABLE IF NOT EXISTS community_comments (
                id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                post_id    UUID NOT NULL REFERENCES community_posts(id) ON DELETE CASCADE,
                author_id  UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                body       TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT NOW(),
                updated_at TIMESTAMP DEFAULT NOW()
            )
        """)

        # ── COMMUNITY LIKES ────────────────────────────────────────────
        cur.execute("""
            CREATE TABLE IF NOT EXISTS community_likes (
                id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                post_id    UUID NOT NULL REFERENCES community_posts(id) ON DELETE CASCADE,
                user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                created_at TIMESTAMP DEFAULT NOW(),
                UNIQUE (post_id, user_id)
            )
        """)

        # ── NOTIFICATION TOKENS ────────────────────────────────────────
        cur.execute("""
            CREATE TABLE IF NOT EXISTS notification_tokens (
                id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                token        VARCHAR UNIQUE NOT NULL,
                platform     VARCHAR,
                device_name  VARCHAR,
                user_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                last_used_at TIMESTAMP DEFAULT NOW(),
                created_at   TIMESTAMP DEFAULT NOW(),
                updated_at   TIMESTAMP DEFAULT NOW()
            )
        """)

        # ── NOTIFICATIONS ──────────────────────────────────────────────
        cur.execute("""
            CREATE TABLE IF NOT EXISTS notifications (
                id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                type       "NotificationType" NOT NULL,
                title      VARCHAR NOT NULL,
                body       VARCHAR NOT NULL,
                data       JSONB,
                sent_at    TIMESTAMP DEFAULT NOW(),
                read_at    TIMESTAMP,
                created_at TIMESTAMP DEFAULT NOW()
            )
        """)

        # ── FARMING REMINDERS ──────────────────────────────────────────
        cur.execute("""
            CREATE TABLE IF NOT EXISTS farming_reminders (
                id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                title           VARCHAR NOT NULL,
                body            VARCHAR NOT NULL,
                type            "NotificationType" DEFAULT 'FARMING_REMINDER',
                scheduled_for   TIMESTAMP NOT NULL,
                is_recurring    BOOLEAN DEFAULT FALSE,
                recurrence_rule VARCHAR,
                last_sent_at    TIMESTAMP,
                created_at      TIMESTAMP DEFAULT NOW(),
                updated_at      TIMESTAMP DEFAULT NOW()
            )
        """)

        # ── FEEDBACK ───────────────────────────────────────────────────
        cur.execute("""
            CREATE TABLE IF NOT EXISTS feedback (
                id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                user_id     UUID REFERENCES users(id) ON DELETE SET NULL,
                rating      NUMERIC(2, 1) NOT NULL,
                category    VARCHAR NOT NULL,
                subject     VARCHAR NOT NULL,
                description TEXT NOT NULL,
                created_at  TIMESTAMP DEFAULT NOW()
            )
        """)

        # ── PASSWORD RESET TOKENS ──────────────────────────────────────
        cur.execute("""
            CREATE TABLE IF NOT EXISTS password_reset_tokens (
                id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                token_hash  VARCHAR NOT NULL,
                expires_at  TIMESTAMP NOT NULL,
                used        BOOLEAN DEFAULT FALSE,
                created_at  TIMESTAMP DEFAULT NOW()
            )
        """)

        conn.commit()
        cur.close()
        conn.close()
        print("Database init: All tables created successfully.")

    except Exception as e:
        print(f"Database init: Database init failed: {e}")
        raise


# ── RUN ────────────────────────────────────────────────────────────────
if __name__ == "__main__":
    init_db()
