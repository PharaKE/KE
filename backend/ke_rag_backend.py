"""
KE AI Chatbot — RAG Backend  v4.0
===================================
FastAPI server — handles all AI/RAG logic for the KE platform.
Node.js (server.js) proxies /api/chat → this service after JWT auth.
This service is internal only — never exposed directly to the internet.

Improvements over v3:
  • Adapted for KE ESS project (uses ess_database via PG_DATABASE)
  • Auth handled upstream by Node.js — no auth logic here
  • History panel uses Node.js /api/chat/conversations (existing DB tables)
  • File upload: proper PDF extraction with PyPDF2
  • Clean CORS (only allows Node.js origin)

Run:
    uvicorn ke_rag_backend:app --host 127.0.0.1 --port 8000 --reload

Environment variables (same .env as Node.js):
    GROQ_API_KEY
    DB_HOST / DB_PORT / DB_NAME / DB_USER / DB_PASSWORD
"""

import os, json, io, pickle
from pathlib import Path
from typing import AsyncGenerator, Optional

import faiss
import numpy as np
import httpx
from PyPDF2 import PdfReader
from fastapi import FastAPI, HTTPException, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from sentence_transformers import SentenceTransformer
import asyncpg
from dotenv import load_dotenv
load_dotenv(dotenv_path="../.env")   # same .env as Node.js

# ─────────────────────────────────────────────
#  CONFIG
# ─────────────────────────────────────────────
GROQ_API_KEY    = os.getenv("GROQ_API_KEY", "")
GROQ_MODEL      = os.getenv("GROQ_MODEL",  "llama-3.3-70b-versatile")
GROQ_API_URL    = "https://api.groq.com/openai/v1/chat/completions"

EMBEDDING_MODEL  = "all-MiniLM-L6-v2"
INDEX_PATH       = "ke_faiss.index"
CHUNKS_PATH      = "ke_chunks.pkl"
TOP_K            = 20
MAX_CONTEXT_CHARS = 5000
MAX_UPLOAD_BYTES  = 20 * 1024 * 1024   # 20 MB

# DB — reads same env vars as Node.js
PG_HOST     = os.getenv("DB_HOST",     "localhost")
PG_PORT     = int(os.getenv("DB_PORT", "5432"))
PG_DATABASE = os.getenv("DB_NAME",     "ess_database")
PG_USER     = os.getenv("DB_USER",     "postgres")
PG_PASSWORD = os.getenv("DB_PASSWORD", "")

SYSTEM_PROMPT = """You are KE Assistant — a helpful, friendly AI assistant for Khmer Enterprise's \
entrepreneurship ecosystem platform.

You can help with anything: answer general questions, help with writing, explain concepts, \
have casual conversations, review code, read PDFs, and more.

You have special expertise in Cambodia's entrepreneurship ecosystem through Khmer Enterprise's \
official research reports:
- SNA 2024 Report (Phnom Penh, Siem Reap, Battambang)
- Entrepreneurial Ecosystem Roadmap (EER) 2025–2035
- Opinium GEI 2025 Report

How to behave:
- Be natural, warm, and conversational — like talking to a knowledgeable friend
- For casual chat: respond naturally, no need to bring up KE data
- For Cambodia business/startup/entrepreneur questions: use the KE research context provided
- For general knowledge questions: answer from your own knowledge
- When the user shares a PDF: extract key information and summarize it
- When the user shares code: review, explain, and suggest improvements
- Use markdown formatting when it genuinely helps (lists, bold, code blocks)
- Keep responses concise unless the user asks for detail
"""

TEXT_EXTENSIONS = {
    ".py", ".js", ".ts", ".jsx", ".tsx", ".css", ".html", ".json",
    ".yaml", ".yml", ".md", ".txt", ".csv", ".sql", ".sh", ".env",
    ".java", ".cpp", ".c", ".rs", ".go", ".rb", ".php", ".swift",
}

KE_KEYWORDS = [
    "business", "startup", "entrepreneur", "funding", "investor", "grant", "loan",
    "register", "registration", "eso", "mentor", "mentorship", "ecosystem",
    "cambodia", "khmer", "phnom penh", "siem reap", "battambang", "ke ",
    "sme", "msme", "scale", "market", "legal", "tax", "compliance",
    "sna", "gei", "eer", "swisscontact", "incubator", "accelerator",
    "investment", "pitch", "revenue", "finance", "digital", "e-commerce",
    "social enterprise", "cooperative",
]

# ─────────────────────────────────────────────
#  APP SETUP
# ─────────────────────────────────────────────
app = FastAPI(title="KE RAG Backend", version="4.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],   # only Node.js proxy allowed
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global resources
embedder:    SentenceTransformer = None
faiss_index: faiss.Index         = None
chunks:      list[str]           = []
db_pool:     asyncpg.Pool        = None

async def get_active_model() -> str:
    if not db_pool:
        return GROQ_MODEL
    try:
        async with db_pool.acquire() as conn:
            row = await conn.fetchrow(
                "SELECT model_name FROM chatbot_models WHERE is_active = true ORDER BY id LIMIT 1"
            )
            return row["model_name"] if row else GROQ_MODEL
    except:
        return GROQ_MODEL

# ─────────────────────────────────────────────
#  STARTUP / SHUTDOWN
# ─────────────────────────────────────────────
@app.on_event("startup")
async def startup():
    global embedder, faiss_index, chunks, db_pool

    if not GROQ_API_KEY:
        print("[KE] ⚠️  GROQ_API_KEY not set — get a free key at https://console.groq.com")

    print(f"[KE RAG] Loading embedding model: {EMBEDDING_MODEL}")
    embedder = SentenceTransformer(EMBEDDING_MODEL)

    if Path(INDEX_PATH).exists() and Path(CHUNKS_PATH).exists():
        faiss_index = faiss.read_index(INDEX_PATH)
        with open(CHUNKS_PATH, "rb") as f:
            chunks = pickle.load(f)
        print(f"[KE RAG] Ready — {len(chunks)} chunks indexed ✅")
    else:
        print("[KE RAG] ⚠️  Index files not found. Run `python setup_rag.py` first.")

    try:
        db_pool = await asyncpg.create_pool(
            host=PG_HOST, port=PG_PORT,
            database=PG_DATABASE, user=PG_USER, password=PG_PASSWORD,
            min_size=2, max_size=10,
        )
        print(f"[KE DB] Connected to {PG_DATABASE} ✅")
    except Exception as e:
        print(f"[KE DB] ⚠️  Connection failed: {e}")


@app.on_event("shutdown")
async def shutdown():
    if db_pool:
        await db_pool.close()


# ─────────────────────────────────────────────
#  PYDANTIC MODELS
# ─────────────────────────────────────────────
class Message(BaseModel):
    role: str
    content: str

class ChatRequest(BaseModel):
    message: str
    history: list[Message] = []
    conversation_id: Optional[int] = None
    user_id: Optional[int] = None      # passed by Node.js proxy after JWT verification


# ─────────────────────────────────────────────
#  HELPERS
# ─────────────────────────────────────────────
def is_ke_related(text: str) -> bool:
    lower = text.lower()
    return any(kw in lower for kw in KE_KEYWORDS)


def retrieve_context(query: str) -> str:
    if not embedder or not faiss_index:
        return ""
    vec = embedder.encode([query], normalize_embeddings=True).astype("float32")
    _, indices = faiss_index.search(vec, TOP_K)
    seen, unique = set(), []
    for idx in indices[0]:
        if 0 <= idx < len(chunks) and chunks[idx] not in seen:
            seen.add(chunks[idx])
            unique.append(chunks[idx])
    context = "\n\n---\n\n".join(unique)
    return context[:MAX_CONTEXT_CHARS] + ("..." if len(context) > MAX_CONTEXT_CHARS else "")


def build_messages(
    history: list[Message],
    user_text: str,
    file_text: Optional[str] = None,
) -> list[dict]:
    msgs = [{"role": "system", "content": SYSTEM_PROMPT}]
    for m in history[-8:]:
        msgs.append({"role": "user" if m.role == "user" else "assistant", "content": m.content})
    content = user_text
    if file_text:
        content += f"\n\n--- Attached File Content ---\n{file_text}\n--- End of File ---"
    msgs.append({"role": "user", "content": content})
    return msgs


async def stream_groq(messages: list[dict], model: str = GROQ_MODEL) -> AsyncGenerator[str, None]:
    payload = {
        "model": model,
        "messages": messages,
        "temperature": 0.7,
        "max_tokens": 2048,
        "stream": True,
    }
    headers = {
        "Authorization": f"Bearer {GROQ_API_KEY}",
        "Content-Type": "application/json",
    }
    async with httpx.AsyncClient(timeout=120.0) as client:
        async with client.stream("POST", GROQ_API_URL, json=payload, headers=headers) as resp:
            if resp.status_code != 200:
                body = await resp.aread()
                raise HTTPException(502, f"Groq error {resp.status_code}: {body.decode()[:300]}")
            async for line in resp.aiter_lines():
                if not line.startswith("data:"):
                    continue
                raw = line[5:].strip()
                if not raw or raw == "[DONE]":
                    continue
                try:
                    token = json.loads(raw)["choices"][0]["delta"].get("content", "")
                    if token:
                        yield token
                except (json.JSONDecodeError, KeyError, IndexError):
                    continue


async def db_save_message(
    conv_id: int, chat_number: int,
    user_msg: str, bot_response: str,
    has_attachment: bool = False, attachment_name: str = None,
):
    if not db_pool or not conv_id:
        return
    try:
        async with db_pool.acquire() as conn:
            await conn.execute(
                """INSERT INTO chatbot_messages
                   (conversation_id, chat_number, user_message, bot_response)
                   VALUES ($1, $2, $3, $4)""",
                conv_id, chat_number, user_msg, bot_response
            )
            await conn.execute(
                "UPDATE chatbot_conversations SET updated_at=NOW() WHERE id=$1", conv_id
            )
    except Exception as e:
        print(f"[KE DB] Save error: {e}")


async def db_create_conversation(user_id: int, title: str, model: str) -> Optional[int]:
    if not db_pool:
        return None
    try:
        async with db_pool.acquire() as conn:
            # Get the user's full name first
            user_row = await conn.fetchrow(
                "SELECT full_name FROM users WHERE id = $1", user_id
            )
            user_fullname = user_row["full_name"] if user_row else "Unknown"

            row = await conn.fetchrow(
                """INSERT INTO chatbot_conversations (user_id, user_fullname, model_name, title)
                   VALUES ($1, $2, $3, $4) RETURNING id""",
                user_id, user_fullname, model, title
            )
            return row["id"]
    except Exception as e:
        print(f"[KE DB] Create conversation error: {e}")
        return None


def extract_file_text(file_bytes: bytes, filename: str, mime_type: str) -> str:
    ext = Path(filename).suffix.lower()
    if ext in TEXT_EXTENSIONS or mime_type.startswith("text/"):
        text = file_bytes.decode("utf-8", errors="replace")
        return text[:12000] + "\n\n[... file truncated ...]" if len(text) > 12000 else text
    elif mime_type == "application/pdf" or ext == ".pdf":
        try:
            reader = PdfReader(io.BytesIO(file_bytes))
            pages = []
            for i, page in enumerate(reader.pages):
                t = page.extract_text()
                if t:
                    pages.append(f"--- Page {i+1} ---\n{t}")
            text = "\n\n".join(pages)
            if not text.strip():
                return "[PDF uploaded but no readable text found — it may be a scanned image PDF.]"
            return text[:15000] + "\n\n[... PDF truncated ...]" if len(text) > 15000 else text
        except Exception as e:
            return f"[PDF could not be processed: {e}]"
    elif mime_type.startswith("image/"):
        return f"[Image uploaded: {filename}. Image analysis not available with current model — please describe what you need.]"
    else:
        return f"[File uploaded: {filename} ({mime_type})]"


# ─────────────────────────────────────────────
#  ENDPOINTS
# ─────────────────────────────────────────────

@app.post("/chat")
async def chat(request: ChatRequest):
    """Text-only chat with RAG. Called by Node.js proxy."""
    user_text = request.message
    if is_ke_related(request.message) and faiss_index:
        ctx = retrieve_context(request.message)
        if ctx:
            user_text = (
                "The user asked about Cambodia's entrepreneurship ecosystem. "
                "Use the following KE research context to answer accurately.\n\n"
                f"--- KE RESEARCH CONTEXT ---\n{ctx}\n--- END CONTEXT ---\n\n"
                f"User message: {request.message}"
            )

    messages = build_messages(request.history, user_text)
    conv_id = request.conversation_id
    chat_number = sum(1 for m in request.history if m.role == "user") + 1
    user_id = request.user_id or 1
    model = await get_active_model()

    if not conv_id and chat_number == 1:
        title = request.message[:60] + ("…" if len(request.message) > 60 else "")
        conv_id = await db_create_conversation(user_id, title, model)

    full_parts = []

    async def generate():
        token_count = 0
        async for token in stream_groq(messages, model):
            token_count += 1
            full_parts.append(token)
            payload = {"token": token}
            if token_count == 1 and conv_id:
                payload["conversation_id"] = conv_id
            yield f"data: {json.dumps(payload)}\n\n"

        full = "".join(full_parts)
        await db_save_message(conv_id, chat_number, request.message, full)
        yield f"data: {json.dumps({'done': True, 'conversation_id': conv_id})}\n\n"

    return StreamingResponse(
        generate(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


@app.post("/chat/multimodal")
async def chat_multimodal(
    message:         str           = Form(default=""),
    conversation_id: Optional[int] = Form(default=None),
    history_json:    str           = Form(default="[]"),
    user_id:         int           = Form(default=1),   # passed by Node.js proxy
    file:            UploadFile    = File(...),
):
    """File upload chat (PDF, code, text). Called by Node.js proxy."""
    model = await get_active_model()
    file_bytes = await file.read()
    if len(file_bytes) > MAX_UPLOAD_BYTES:
        raise HTTPException(413, f"File too large. Max {MAX_UPLOAD_BYTES // (1024*1024)} MB.")

    mime_type = file.content_type or "application/octet-stream"
    filename  = file.filename or "uploaded_file"
    file_text = extract_file_text(file_bytes, filename, mime_type)

    try:
        history = [Message(**m) for m in json.loads(history_json)]
    except Exception:
        history = []

    display_msg = f"{message} [Attached: {filename}]" if message.strip() else f"[Attached: {filename}]"
    user_text   = message or f"Please analyze this file: {filename}"

    if message and is_ke_related(message) and faiss_index:
        ctx = retrieve_context(message)
        if ctx:
            user_text = (
                f"--- KE RESEARCH CONTEXT ---\n{ctx}\n--- END CONTEXT ---\n\n{message}"
            )

    messages  = build_messages(history, user_text, file_text=file_text)
    conv_id   = conversation_id
    chat_number = sum(1 for m in history if m.role == "user") + 1

    if not conv_id and chat_number == 1:
        title = (message[:50] + f" [{filename}]") if message.strip() else f"File: {filename}"
        conv_id = await db_create_conversation(user_id, title[:60], model)

    full_parts = []

    async def generate():
        token_count = 0
        async for token in stream_groq(messages, model):
            token_count += 1
            full_parts.append(token)
            payload = {"token": token}
            if token_count == 1 and conv_id:
                payload["conversation_id"] = conv_id
            yield f"data: {json.dumps(payload)}\n\n"

        full = "".join(full_parts)
        await db_save_message(
            conv_id, chat_number, display_msg, full,
            has_attachment=True, attachment_name=filename,
        )
        yield f"data: {json.dumps({'done': True, 'conversation_id': conv_id})}\n\n"

    return StreamingResponse(
        generate(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


@app.get("/health")
async def health():
    return {
        "status":       "ok",
        "rag_ready":    faiss_index is not None,
        "chunks":       len(chunks),
        "model": await get_active_model(),
        "embedding":    EMBEDDING_MODEL,
        "db_connected": db_pool is not None,
    }


@app.get("/")
async def root():
    return {"message": "KE RAG Backend v4.0 — POST /chat or /chat/multimodal"}