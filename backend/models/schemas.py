from pydantic import BaseModel
from typing import Optional


class ChatRequest(BaseModel):
    message: str
    agent: Optional[str] = None  # defaults to orchestrator
    timeout: Optional[int] = None  # defaults to 300s


class ChatEvent(BaseModel):
    type: str  # "text", "thinking", "tool", "error", "done"
    text: Optional[str] = None
    data: Optional[dict] = None
    exit_code: Optional[int] = None


class AgentStatus(BaseModel):
    name: str
    status: str  # "idle", "busy", "error", "unknown"
    model: str = ""
    pid: str = ""
    uptime: str = ""
    lastPromptTime: str = ""


class SessionInfo(BaseModel):
    agent: str
    session_id: Optional[str] = None
    status: str = "unknown"
