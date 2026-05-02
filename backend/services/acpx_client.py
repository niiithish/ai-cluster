"""
Client for the agent-runner HTTP bridge.
Handles SSE streaming from acpx via the bridge.
"""

import httpx
import json
from typing import AsyncGenerator
from config import AGENT_RUNNER_URL, DEFAULT_TIMEOUT


async def send_prompt(
    agent: str,
    message: str,
    timeout: int = DEFAULT_TIMEOUT,
) -> AsyncGenerator[dict, None]:
    """
    Send a prompt to an agent and yield SSE events as dicts.
    The agent-runner bridge returns NDJSON-wrapped SSE events.
    """
    url = f"{AGENT_RUNNER_URL}/api/sessions/{agent}/prompt"
    payload = {"message": message, "format": "json", "timeout": timeout}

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


async def get_sessions() -> list[dict]:
    """List all acpx sessions."""
    url = f"{AGENT_RUNNER_URL}/api/sessions"
    async with httpx.AsyncClient(timeout=10) as client:
        try:
            resp = await client.get(url)
            text = resp.text
            # Parse TSV format: id\tname\tcwd\tcreated
            sessions = []
            for line in text.strip().split("\n"):
                if not line.strip():
                    continue
                parts = line.split("\t")
                if len(parts) >= 2:
                    sessions.append({
                        "id": parts[0].replace(" [closed]", ""),
                        "name": parts[1],
                        "closed": "[closed]" in parts[0],
                    })
            return sessions
        except Exception:
            return []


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
    """Get status for all agents in one call."""
    agents = ["orchestrator", "developer", "reviewer", "qa"]
    results = []
    for name in agents:
        try:
            raw = await get_session_status(name)
            # Map acpx status to our status enum
            acpx_status = raw.get("status", "unknown")
            if acpx_status in ("running", "idle"):
                status = "idle"
            elif acpx_status in ("prompting", "busy"):
                status = "busy"
            elif acpx_status == "error":
                status = "error"
            else:
                status = "unknown"

            results.append({
                "name": name,
                "status": status,
                "model": raw.get("model", ""),
                "pid": raw.get("pid", ""),
                "uptime": raw.get("uptime", ""),
                "lastPromptTime": raw.get("lastPromptTime", ""),
            })
        except Exception:
            results.append({
                "name": name,
                "status": "unknown",
                "model": "",
                "pid": "",
                "uptime": "",
                "lastPromptTime": "",
            })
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
