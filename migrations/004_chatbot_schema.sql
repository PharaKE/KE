-- ════════════════════════════════════════════════════════════
-- 004_chatbot_schema.sql  (REVISED)
-- Chatbot Module Database Schema
-- Database: ess_database
-- Tables: chatbot_models, chatbot_conversations, chatbot_messages
--
-- DESIGN DECISIONS:
--   - chatbot_models stores model_name + api_endpoint only.
--     NO api_key column — secret stays in .env as GROQ_API_KEY.
--     This lets you hot-swap models via SQL without a server restart,
--     while keeping credentials out of the database entirely.
--   - chatbot_conversations stores model_name as a plain VARCHAR
--     (snapshot of which model was used — no FK dependency).
--   - References users(id) instead of login_users(id).
-- ════════════════════════════════════════════════════════════

-- =============================================
-- 1. Chatbot Models
-- Stores which Groq models are available.
-- Switch the active model by flipping is_active — no restart needed.
-- api_key is intentionally NOT stored here (lives in .env).
-- =============================================
CREATE TABLE IF NOT EXISTS chatbot_models (
    id           SERIAL PRIMARY KEY,
    model_name   VARCHAR(255) NOT NULL UNIQUE,
    api_endpoint TEXT NOT NULL DEFAULT 'https://api.groq.com/openai/v1/chat/completions',
    description  TEXT,
    is_active    BOOLEAN NOT NULL DEFAULT false,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Seed: available Groq models (only one active at a time)
INSERT INTO chatbot_models (model_name, description, is_active) VALUES
    ('llama-3.3-70b-versatile', 'Groq Llama 3.3 70B — fast, default choice',        true),
    ('openai/gpt-oss-120b',      'Groq openai/gpt-oss-120b — larger context window',         false),
    ('llama-3.1-8b-instant',    'Groq Llama 3.1 8B — fastest, minimal cost',         false)
ON CONFLICT (model_name) DO UPDATE SET
    description = EXCLUDED.description,
    updated_at  = NOW();

-- Auto-update updated_at for models
CREATE OR REPLACE FUNCTION update_chatbot_models_timestamp()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_chatbot_models_updated ON chatbot_models;
CREATE TRIGGER trg_chatbot_models_updated
    BEFORE UPDATE ON chatbot_models
    FOR EACH ROW EXECUTE FUNCTION update_chatbot_models_timestamp();

-- 1. Conversations
CREATE TABLE IF NOT EXISTS chatbot_conversations (
    id            SERIAL PRIMARY KEY,
    user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    user_fullname VARCHAR(255),
    model_name    VARCHAR(255) NOT NULL DEFAULT 'llama-3.3-70b-versatile',
    title         VARCHAR(255) NOT NULL DEFAULT 'New Conversation',
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- 2. Messages
CREATE TABLE IF NOT EXISTS chatbot_messages (
    id                 SERIAL PRIMARY KEY,
    conversation_id    INTEGER NOT NULL REFERENCES chatbot_conversations(id) ON DELETE CASCADE,
    chat_number        INTEGER NOT NULL,
    user_message       TEXT    NOT NULL,
    bot_response       TEXT    NOT NULL,
    created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Indexes ───────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_chatbot_conversations_user
    ON chatbot_conversations(user_id);

CREATE INDEX IF NOT EXISTS idx_chatbot_conversations_updated
    ON chatbot_conversations(updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_chatbot_messages_conv
    ON chatbot_messages(conversation_id);

CREATE INDEX IF NOT EXISTS idx_chatbot_messages_conv_chatnum
    ON chatbot_messages(conversation_id, chat_number);

-- ── Auto-update updated_at ────────────────────────────────
CREATE OR REPLACE FUNCTION update_chatbot_conversations_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_chatbot_conversations_updated ON chatbot_conversations;
CREATE TRIGGER trg_chatbot_conversations_updated
    BEFORE UPDATE ON chatbot_conversations
    FOR EACH ROW
    EXECUTE FUNCTION update_chatbot_conversations_timestamp();