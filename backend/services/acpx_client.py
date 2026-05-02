"""
Client for the agent-runner HTTP bridge.
Handles SSE streaming from acpx via the bridge.
"""

import httpx
import json
from typing import AsyncGenerator
from config import AGENT_RUNNER_URL, DEFAULT_TIMEOUT


# ── Shared utilities ─────────────────────────────────────────────


def map_acpx_status(raw_status: str) -> str:
    """Map acpx session status string to our status enum."""
    if raw_status in ("idle",):
        return "idle"
    elif raw_status in ("running", "prompting", "busy"):
        return "busy"
    elif raw_status == "error":
        return "error"
    return "unknown"


# ── Streaming prompt ─────────────────────────────────────────────


async def send_prompt(
    agent: str,
    message: str,
    timeout: int = DEFAULT_TIMEOUT,
    model: str | None = None,
) -> AsyncGenerator[dict, None]:
    """
    Send a prompt to an agent and yield SSE events as dicts.
    The agent-runner bridge returns SSE-formatted events.
    """
    url = f"{AGENT_RUNNER_URL}/api/sessions/{agent}/prompt"
    payload = {"message": message, "format": "json", "timeout": timeout}
    if model:
        payload["model"] = model

    async with httpx.AsyncClient(timeout=httpx.Timeout(timeout + 30)) as client:
        async with client.stream("POST", url, json=payload) as response:
            if response.status_code != 200:
                body = await response.aread()
                yield {
                    "type": "error",
                    "text": f"Agent runner returned {response.status_code}: {body.decode()}",
                }
                return

            async for line in response.aiter_lines():
                if not line.startswith("data: "):
                    continue
                data_str = line[6:]  # strip "data: " prefix
                if data_str == "[DONE]":
                    return
                try:
                    event = json.loads(data_str)
                    yield event
                except json.JSONDecodeError:
                    yield {"type": "text", "text": data_str}


# ── Session management ───────────────────────────────────────────


async def get_session_status(agent: str) -> dict:
    """Get status of a specific agent session."""
    url = f"{AGENT_RUNNER_URL}/api/sessions/{agent}/status"
    async with httpx.AsyncClient(timeout=10) as client:
        try:
            resp = await client.get(url)
            text = resp.text
            # Parse key: value format from acpx status output
            status = {}
            for line in text.strip().split("\n"):
                if ":" in line:
                    key, _, value = line.partition(":")
                    status[key.strip()] = value.strip()
            return status
        except Exception:
            return {"status": "unknown"}


async def get_all_agent_status() -> list[dict]:
    """Get status for all agents by querying agent-runner health first."""
    # Get agent list from agent-runner (single source of truth)
    agents = ["orchestrator", "developer", "reviewer", "qa"]
    try:
        async with httpx.AsyncClient(timeout=5) as client:
            resp = await client.get(f"{AGENT_RUNNER_URL}/health")
            data = resp.json()
            agents = data.get("agents", agents)
    except Exception:
        pass

    results = []
    for name in agents:
        try:
            raw = await get_session_status(name)
            results.append(
                {
                    "name": name,
                    "status": map_acpx_status(raw.get("status", "unknown")),
                    "model": raw.get("model", ""),
                    "pid": raw.get("pid", ""),
                    "uptime": raw.get("uptime", ""),
                    "lastPromptTime": raw.get("lastPromptTime", ""),
                }
            )
        except Exception:
            results.append(
                {
                    "name": name,
                    "status": "unknown",
                    "model": "",
                    "pid": "",
                    "uptime": "",
                    "lastPromptTime": "",
                }
            )
    return results


async def init_sessions() -> dict:
    """Initialize all agent sessions."""
    url = f"{AGENT_RUNNER_URL}/api/sessions/init"
    async with httpx.AsyncClient(timeout=60) as client:
        try:
            resp = await client.post(url)
            return resp.json()
        except Exception as e:
            return {"error": str(e)}
