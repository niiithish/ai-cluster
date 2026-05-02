"""
Chat router — simple one-off chat endpoints for testing and quick prompts.
For full conversation management, use /api/conversations instead.
"""

import json
from fastapi import APIRouter
from sse_starlette.sse import EventSourceResponse
from models.schemas import ChatRequest
from services.acpx_client import send_prompt
from config import DEFAULT_AGENT

router = APIRouter(prefix="/api/chat", tags=["chat"])


@router.post("")
async def chat(request: ChatRequest):
    """
    Send a one-off message to an agent (SSE streaming).
    For conversation tracking, use POST /api/conversations/:id/messages instead.
    """
    agent = request.agent or DEFAULT_AGENT
    timeout = request.timeout or 300

    async def event_generator():
        try:
            async for event in send_prompt(
                agent, request.message, timeout, request.model
            ):
                event_type = event.get("type", "unknown")
                if event_type == "text":
                    yield {
                        "event": "text",
                        "data": json.dumps(
                            {"text": event.get("text", ""), "agent": agent}
                        ),
                    }
                elif event_type == "thinking":
                    yield {
                        "event": "thinking",
                        "data": json.dumps(
                            {"text": event.get("text", ""), "agent": agent}
                        ),
                    }
                elif event_type == "tool":
                    yield {
                        "event": "tool",
                        "data": json.dumps(
                            {
                                "agent": agent,
                                **{
                                    k: event.get(k)
                                    for k in (
                                        "tool",
                                        "status",
                                        "delegationTarget",
                                        "input",
                                        "output",
                                        "toolCallId",
                                    )
                                },
                            }
                        ),
                    }
                elif event_type == "error":
                    yield {
                        "event": "error",
                        "data": json.dumps(
                            {
                                "agent": agent,
                                "error": event.get(
                                    "error", event.get("text", "Unknown error")
                                ),
                            }
                        ),
                    }
                elif event_type == "done":
                    yield {
                        "event": "done",
                        "data": json.dumps(
                            {"agent": agent, "exitCode": event.get("exitCode", 0)}
                        ),
                    }
                else:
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
    Send a message and return the full response (non-streaming).
    Useful for testing and scripts.
    """
    agent = request.agent or DEFAULT_AGENT
    timeout = request.timeout or 300

    full_text = ""
    async for event in send_prompt(agent, request.message, timeout):
        if event.get("type") == "text":
            full_text += event.get("text", "")
        elif event.get("type") == "done":
            break
        elif event.get("type") == "error":
            return {
                "error": event.get("error", event.get("text", "Unknown error")),
                "agent": agent,
            }

    return {"agent": agent, "response": full_text}
