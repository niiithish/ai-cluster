import os

AGENT_RUNNER_URL = os.getenv("AGENT_RUNNER_URL", "http://agent-runner:3001")
DEFAULT_AGENT = os.getenv("DEFAULT_AGENT", "orchestrator")
DEFAULT_TIMEOUT = int(os.getenv("DEFAULT_TIMEOUT", "300"))
CORS_ORIGINS = os.getenv("CORS_ORIGINS", "http://localhost:3000").split(",")
