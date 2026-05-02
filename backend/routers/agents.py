"""
Agents router — status, management, cancel, and history of Pi agent sessions.
"""

from fastapi import APIRouter
import httpx
from services.acpx_client import (
    get_all_agent_status,
    get_session_status,
    init_sessions,
    map_acpx_status,
)
from models.schemas import AgentStatus
from config import AGENT_RUNNER_URL

router = APIRouter(prefix="/api/agents", tags=["agents"])


@router.get("")
async def list_agents():
    """List all agents with their current status."""
    return await get_all_agent_status()


@router.get("/{name}")
async def get_agent(name: str):
    """Get detailed status of a specific agent."""
    raw = await get_session_status(name)
    return AgentStatus(
        name=name,
        status=map_acpx_status(raw.get("status", "unknown")),
        model=raw.get("model", ""),
        pid=raw.get("pid", ""),
        uptime=raw.get("uptime", ""),
        lastPromptTime=raw.get("lastPromptTime", ""),
    )


@router.post("/init")
async def initialize_sessions():
    """Initialize all agent sessions. Called on startup or to recover."""
    return await init_sessions()


@router.post("/reset")
async def reset_sessions():
    """Reset all agent sessions."""
    url = f"{AGENT_RUNNER_URL}/api/sessions/reset"
    async with httpx.AsyncClient(timeout=60) as client:
        try:
            resp = await client.post(url)
            return resp.json()
        except Exception as e:
            return {"status": "error", "error": str(e)}


@router.get("/{name}/status")
async def agent_status(name: str):
    """Get the raw status from acpx for a specific agent."""
    return await get_session_status(name)


@router.post("/{name}/cancel")
async def cancel_agent(name: str):
    """Cancel the in-flight prompt for an agent. Uses acpx cooperative cancel."""
    url = f"{AGENT_RUNNER_URL}/api/sessions/{name}/cancel"
    async with httpx.AsyncClient(timeout=10) as client:
        try:
            resp = await client.post(url)
            return resp.json()
        except Exception as e:
            return {"status": "error", "error": str(e)}


@router.get("/{name}/history")
async def agent_history(name: str):
    """Get acpx-native turn history for an agent session."""
    url = f"{AGENT_RUNNER_URL}/api/sessions/{name}/history"
    async with httpx.AsyncClient(timeout=10) as client:
        try:
            resp = await client.get(url)
            return resp.json()
        except Exception as e:
            return {"entries": [], "error": str(e)}
