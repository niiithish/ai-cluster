"""
Agents router — status and management of the 4 Pi agent sessions.
"""

from fastapi import APIRouter
from services.acpx_client import get_all_agent_status, get_session_status, init_sessions
from models.schemas import AgentStatus, SessionInfo

router = APIRouter(prefix="/api/agents", tags=["agents"])

AGENTS = ["orchestrator", "developer", "reviewer", "qa"]


@router.get("")
async def list_agents():
    """List all agents with their current status."""
    return await get_all_agent_status()


@router.get("/{name}")
async def get_agent(name: str):
    """Get detailed status of a specific agent."""
    if name not in AGENTS:
        return {"error": f"Unknown agent: {name}. Valid agents: {AGENTS}"}
    raw = await get_session_status(name)
    acpx_status = raw.get("status", "unknown")
    if acpx_status in ("running", "idle"):
        status = "idle"
    elif acpx_status in ("prompting", "busy"):
        status = "busy"
    elif acpx_status == "error":
        status = "error"
    else:
        status = "unknown"
    return AgentStatus(
        name=name,
        status=status,
        model=raw.get("model", ""),
        pid=raw.get("pid", ""),
        uptime=raw.get("uptime", ""),
        lastPromptTime=raw.get("lastPromptTime", ""),
    )


@router.post("/init")
async def initialize_sessions():
    """Initialize all agent sessions. Called on startup or to recover."""
    result = await init_sessions()
    return result


@router.get("/{name}/status")
async def agent_status(name: str):
    """Get the raw status from acpx for a specific agent."""
    if name not in AGENTS:
        return {"error": f"Unknown agent: {name}. Valid agents: {AGENTS}"}
    return await get_session_status(name)
