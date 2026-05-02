"""
FastAPI backend for the multi-agent AI coding system.
Routes messages from the web UI to acpx-managed Pi agent sessions.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import httpx
from config import CORS_ORIGINS, AGENT_RUNNER_URL
from routers import chat, agents, conversations
from services.acpx_client import init_sessions


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Initialize agent sessions on startup."""
    print("[backend] Initializing agent sessions...")
    result = await init_sessions()
    print(f"[backend] Session init result: {result}")
    yield
    print("[backend] Shutting down...")


app = FastAPI(
    title="AI Cluster v2 — Multi-Agent API",
    description="Backend for the local multi-agent AI coding system using Pi + acpx",
    version="2.0.0",
    lifespan=lifespan,
)

# CORS for the Next.js frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(conversations.router)  # /api/conversations — primary frontend API
app.include_router(chat.router)  # /api/chat — backward compat / testing
app.include_router(agents.router)  # /api/agents — agent status & management


@app.get("/health")
async def health():
    return {"status": "ok"}


@app.get("/api/models")
async def list_models():
    """Get available models from agent-runner."""
    url = f"{AGENT_RUNNER_URL}/api/models"
    async with httpx.AsyncClient(timeout=10) as client:
        try:
            resp = await client.get(url)
            return resp.json()
        except Exception as e:
            return {"models": {}, "error": str(e)}
