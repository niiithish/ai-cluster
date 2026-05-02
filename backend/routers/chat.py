"""
Chat router — handles user messages, routes to agents, streams responses.
"""

import json
import uuid
from fastapi import APIRouter, Request
from fastapi.responses import StreamingResponse
from sse_starlette.sse import EventSourceResponse
from models.schemas import ChatRequest
from services.acpx_client import send_prompt
from services.session_manager import session_manager
from config import DEFAULT_AGENT

router = APIRouter(prefix="/api/chat", tags=["chat"])


@router.post("")
async def chat(request: ChatRequest):
    """
    Send a message to an agent and return a streaming SSE response.
    The frontend can specify which agent to target, or default to orchestrator.
    """
    agent = request.agent or DEFAULT_AGENT
    timeout = request.timeout or 300

    # Track the conversation
    conversation_id = str(uuid.uuid4())
    session_manager.get_or_create(conversation_id, agent)

    async def event_generator():
        full_text = ""
        try:
            async for event in send_prompt(agent, request.message, timeout):
                event_type = event.get("type", "unknown")

                if event_type == "text":
                    text = event.get("text", "")
                    full_text += text
                    yield {
                        "event": "text",
                        "data": json.dumps({"text": text, "agent": agent}),
                    }

                elif event_type == "thinking":
                    yield {
                        "event": "thinking",
                        "data": json.dumps({
                            "text": event.get("text", ""),
                            "agent": agent,
                        }),
                    }

                elif event_type == "tool":
                    yield {
                        "event": "tool",
                        "data": json.dumps({
                            "agent": agent,
                            "tool": event.get("tool", "unknown"),
                            "status": event.get("status", "running"),
                        }),
                    }

                elif event_type == "error":
                    yield {
                        "event": "error",
                        "data": json.dumps({
                            "agent": agent,
                            "error": event.get("error", event.get("text", "Unknown error")),
                        }),
                    }

                elif event_type == "done":
                    yield {
                        "event": "done",
                        "data": json.dumps({
                            "agent": agent,
                            "exitCode": event.get("exitCode", 0),
                        }),
                    }

                else:
                    # Forward unknown events as-is
                    yield {
                        "event": event_type,
                        "data": json.dumps({"agent": agent, "raw": event}),
                    }

        except Exception as e:
            yield {
                "event": "error",
                "data": json.dumps({"agent": agent, "error": str(e)}),
            }

    return EventSourceResponse(event_generator())


@router.post("/direct")
async def chat_direct(request: ChatRequest):
    """
    Send a message directly to a specific agent (no orchestrator routing).
    Returns the full text response (non-streaming).
    """
    agent = request.agent or "orchestrator"
    timeout = request.timeout or 300

    full_text = ""
    async for event in send_prompt(agent, request.message, timeout):
        if event.get("type") == "text":
            full_text += event.get("text", "")
        elif event.get("type") == "done":
            break
        elif event.get("type") == "error":
            return {"error": event.get("text", "Unknown error"), "agent": agent}

    return {"agent": agent, "response": full_text}
