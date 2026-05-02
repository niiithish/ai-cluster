"""
Manages the mapping between frontend conversation IDs and acpx agent sessions.
Since acpx handles session persistence natively, this is mostly a thin layer
that tracks which agent each conversation is routed to.
"""

from dataclasses import dataclass, field
from typing import Optional


@dataclass
class Conversation:
    id: str
    agent: str = "orchestrator"
    created_at: float = 0.0
    last_message_at: float = 0.0


class SessionManager:
    """In-memory conversation tracking. acpx handles the actual Pi session persistence."""

    def __init__(self):
        self._conversations: dict[str, Conversation] = {}

    def get_or_create(self, conversation_id: str, agent: Optional[str] = None) -> Conversation:
        import time

        if conversation_id not in self._conversations:
            self._conversations[conversation_id] = Conversation(
                id=conversation_id,
                agent=agent or "orchestrator",
                created_at=time.time(),
                last_message_at=time.time(),
            )
        elif agent:
            self._conversations[conversation_id].agent = agent

        self._conversations[conversation_id].last_message_at = time.time()
        return self._conversations[conversation_id]

    def get(self, conversation_id: str) -> Optional[Conversation]:
        return self._conversations.get(conversation_id)

    def list_conversations(self) -> list[Conversation]:
        return list(self._conversations.values())


# Singleton
session_manager = SessionManager()
