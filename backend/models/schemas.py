from pydantic import BaseModel
from typing import Optional


class ChatRequest(BaseModel):
    message: str
    agent: Optional[str] = None  # defaults to orchestrator
    timeout: Optional[int] = None  # defaults to 300s
    model: Optional[str] = None


class CreateConversationRequest(BaseModel):
    agent: Optional[str] = "orchestrator"
    title: Optional[str] = None


class SendMessageRequest(BaseModel):
    message: str
    agent: Optional[str] = None  # override conversation's default agent
    timeout: Optional[int] = None
    model: Optional[str] = None


class AgentStatus(BaseModel):
    name: str
    status: str  # "idle", "busy", "error", "unknown"
    model: str = ""
    pid: str = ""
    uptime: str = ""
    lastPromptTime: str = ""
