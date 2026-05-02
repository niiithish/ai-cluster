"""
Conversations router — CRUD for conversations + message streaming.
This is the primary API the frontend uses.
"""

import json
from dataclasses import asdict
from fastapi import APIRouter, HTTPException
from sse_starlette.sse import EventSourceResponse
from models.schemas import CreateConversationRequest, SendMessageRequest
from services.acpx_client import send_prompt
from services.conversation_store import ConversationStore
from config import DEFAULT_AGENT, DATA_DIR

router = APIRouter(prefix="/api/conversations", tags=["conversations"])
store = ConversationStore(data_dir=DATA_DIR)


@router.post("")
async def create_conversation(request: CreateConversationRequest):
    """Create a new conversation."""
    conv = store.create(
        agent=request.agent or DEFAULT_AGENT,
        title=request.title,
    )
    return {
        "id": conv.id,
        "title": conv.title,
        "agent": conv.agent,
        "created_at": conv.created_at,
    }


@router.get("")
async def list_conversations():
    """List all conversations (summaries, most recent first)."""
    return store.list_all()


@router.get("/{conversation_id}")
async def get_conversation(conversation_id: str):
    """Get a conversation with all messages and events."""
    conv = store.get(conversation_id)
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return asdict(conv)


@router.patch("/{conversation_id}")
async def update_conversation(conversation_id: str, title: str):
    """Update conversation title."""
    if not store.update_title(conversation_id, title):
        raise HTTPException(status_code=404, detail="Conversation not found")
    return {"ok": True}


@router.delete("/{conversation_id}")
async def delete_conversation(conversation_id: str):
    """Delete a conversation."""
    if not store.delete(conversation_id):
        raise HTTPException(status_code=404, detail="Conversation not found")
    return {"ok": True}


@router.get("/{conversation_id}/messages")
async def get_messages(conversation_id: str):
    """Get all messages for a conversation."""
    conv = store.get(conversation_id)
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return [asdict(m) for m in conv.messages]


@router.post("/{conversation_id}/messages")
async def send_message(conversation_id: str, request: SendMessageRequest):
    """
    Send a message within a conversation and stream the response via SSE.
    Events include text, thinking, tool calls (with delegation info), and done.
    Delegation events show when orchestrator sends work to other agents.
    """
    conv = store.get(conversation_id)
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")

    agent = request.agent or conv.agent
    timeout = request.timeout or 300

    # Save user message
    store.add_message(conversation_id, "user", request.message, agent)

    async def event_generator():
        full_text = ""
        events = []

        try:
            async for event in send_prompt(
                agent, request.message, timeout, request.model
            ):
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
                        "data": json.dumps(
                            {
                                "text": event.get("text", ""),
                                "agent": agent,
                            }
                        ),
                    }

                elif event_type == "tool":
                    tool_data = {
                        "agent": agent,
                        "tool": event.get("tool", "unknown"),
                        "status": event.get("status", "running"),
                        "delegationTarget": event.get("delegationTarget"),
                        "input": event.get("input"),
                        "output": event.get("output"),
                        "toolCallId": event.get("toolCallId"),
                    }
                    events.append({"type": "tool", "data": tool_data})
                    yield {
                        "event": "tool",
                        "data": json.dumps(tool_data),
                    }

                elif event_type == "error":
                    error_text = event.get("error", event.get("text", "Unknown error"))
                    events.append({"type": "error", "data": {"error": error_text}})
                    yield {
                        "event": "error",
                        "data": json.dumps({"agent": agent, "error": error_text}),
                    }

                elif event_type == "done":
                    # Save assistant response with all collected events
                    store.add_message(
                        conversation_id, "assistant", full_text, agent, events
                    )
                    yield {
                        "event": "done",
                        "data": json.dumps(
                            {
                                "agent": agent,
                                "exitCode": event.get("exitCode", 0),
                            }
                        ),
                    }

                else:
                    yield {
                        "event": event_type,
                        "data": json.dumps({"agent": agent, "raw": event}),
                    }

        except Exception as e:
            # Save partial response if any
            if full_text:
                store.add_message(
                    conversation_id, "assistant", full_text, agent, events
                )
            yield {
                "event": "error",
                "data": json.dumps({"agent": agent, "error": str(e)}),
            }

    return EventSourceResponse(event_generator())
