"""
Persistent conversation store — tracks conversations, messages, and delegation events.
File-backed so conversations survive backend restarts. acpx handles the actual
Pi session persistence; this stores the UI-level conversation history.
"""

import json
import time
import uuid
from dataclasses import dataclass, field, asdict
from pathlib import Path
from typing import Optional


@dataclass
class Message:
    id: str
    role: str  # "user" | "assistant"
    content: str
    agent: str
    timestamp: float
    events: list[dict] = field(default_factory=list)  # tool calls, delegations, thinking


@dataclass
class Conversation:
    id: str
    title: str
    agent: str  # primary agent (usually "orchestrator")
    created_at: float
    updated_at: float
    messages: list[Message] = field(default_factory=list)


class ConversationStore:
    """File-backed conversation store with in-memory cache."""

    def __init__(self, data_dir: str):
        self._data_dir = Path(data_dir)
        self._data_dir.mkdir(parents=True, exist_ok=True)
        self._cache: dict[str, Conversation] = {}
        self._load_all()

    def create(self, agent: str = "orchestrator", title: Optional[str] = None) -> Conversation:
        conv = Conversation(
            id=str(uuid.uuid4()),
            title=title or "New conversation",
            agent=agent,
            created_at=time.time(),
            updated_at=time.time(),
        )
        self._cache[conv.id] = conv
        self._persist(conv)
        return conv

    def get(self, conversation_id: str) -> Optional[Conversation]:
        return self._cache.get(conversation_id)

    def list_all(self) -> list[dict]:
        """Return conversation summaries sorted by most recent."""
        return sorted(
            [
                {
                    "id": c.id,
                    "title": c.title,
                    "agent": c.agent,
                    "created_at": c.created_at,
                    "updated_at": c.updated_at,
                    "message_count": len(c.messages),
                    "preview": c.messages[-1].content[:100] if c.messages else "",
                }
                for c in self._cache.values()
            ],
            key=lambda x: x["updated_at"],
            reverse=True,
        )

    def add_message(
        self,
        conversation_id: str,
        role: str,
        content: str,
        agent: str,
        events: Optional[list[dict]] = None,
    ) -> Optional[Message]:
        conv = self._cache.get(conversation_id)
        if not conv:
            return None

        msg = Message(
            id=str(uuid.uuid4()),
            role=role,
            content=content,
            agent=agent,
            timestamp=time.time(),
            events=events or [],
        )
        conv.messages.append(msg)
        conv.updated_at = time.time()

        # Auto-title from first user message
        if conv.title == "New conversation" and role == "user":
            conv.title = content[:80] + ("..." if len(content) > 80 else "")

        self._persist(conv)
        return msg

    def update_title(self, conversation_id: str, title: str) -> bool:
        conv = self._cache.get(conversation_id)
        if not conv:
            return False
        conv.title = title
        conv.updated_at = time.time()
        self._persist(conv)
        return True

    def delete(self, conversation_id: str) -> bool:
        if conversation_id in self._cache:
            del self._cache[conversation_id]
            (self._data_dir / f"{conversation_id}.json").unlink(missing_ok=True)
            return True
        return False

    def _persist(self, conv: Conversation):
        path = self._data_dir / f"{conv.id}.json"
        with open(path, "w") as f:
            json.dump(asdict(conv), f, indent=2)

    def _load_all(self):
        for path in self._data_dir.glob("*.json"):
            try:
                with open(path) as f:
                    data = json.load(f)
                messages = [Message(**m) for m in data.pop("messages", [])]
                conv = Conversation(**data, messages=messages)
                self._cache[conv.id] = conv
            except Exception as e:
                print(f"[store] Failed to load {path.name}: {e}")
