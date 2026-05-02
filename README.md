# AI Cluster v2 — Local Multi-Agent AI Coding System

A local multi-agent AI coding assistant using **Pi** (coding agent) + **acpx** (ACP client) for persistent agent sessions, with a **FastAPI** backend and **Next.js + Bun + ShadCN** frontend.

## Architecture

```
┌──────────────┐     ┌──────────────┐     ┌────────────────────────┐
│  Next.js     │────▶│  FastAPI     │────▶│  Agent Runner          │
│  Frontend    │     │  Backend     │     │  (Node.js + Pi + acpx) │
│  :3000       │     │  :8000       │     │  :3001                  │
│              │     │              │     │                         │
│  ShadCN UI   │     │  Routes to   │     │  4 persistent Pi       │
│  SSE stream  │     │  agent-runner│    │  sessions via acpx:     │
│              │     │  via HTTP    │     │                         │
│              │     │              │     │  🎯 orchestrator        │
│              │     │              │     │  💻 developer           │
│              │     │              │     │  🔍 reviewer            │
│              │     │              │     │  🧪 qa                  │
└──────────────┘     └──────────────┘     └────────────────────────┘
```

### How Agents Communicate

The **Orchestrator** receives user input and delegates to other agents using `acpx pi` commands via Pi's `exec` (bash) tool:

```
User → FastAPI → acpx pi -s orchestrator --model opencode-go/glm-5.1 "build auth feature"
                        ↓
                Orchestrator decides to delegate:
                exec: acpx pi --cwd /workspaces/developer -s developer --model opencode-go/glm-5.1 "implement auth" --format quiet
                exec: acpx pi --cwd /workspaces/reviewer -s reviewer --model opencode-go/glm-5.1 "review auth code" --format quiet
                exec: acpx pi --cwd /workspaces/qa -s qa --model opencode-go/glm-5.1 "write auth tests" --format quiet
                        ↓
                Orchestrator synthesizes results → response to user
```

Each agent has its **own persistent Pi session** managed by acpx. Sessions survive across prompts — acpx reconnects automatically using ACP `session/resume`.

### Key Technologies

| Component | Technology | Purpose |
|-----------|-----------|---------|
| Agent | [Pi](https://shittycodingagent.ai) | Terminal coding agent with AGENTS.md, sessions, tools |
| Session management | [acpx](https://github.com/openclaw/acpx) | Headless ACP client for persistent Pi sessions |
| Protocol | [ACP](https://agentclientprotocol.com) | Agent Client Protocol — JSON-RPC over stdio |
| Backend | [FastAPI](https://fastapi.tiangolo.com) | Routes frontend messages to agent-runner |
| Frontend | [Next.js](https://nextjs.org) + [Bun](https://bun.sh) + [ShadCN](https://ui.shadcn.com) | Chat UI |

## Quick Start (Mac)

### Prerequisites

1. **Docker Desktop** — [install](https://docs.docker.com/desktop/install/mac/)

### Step 1: Clone and configure

```bash
cd ~/Work
git clone <your-repo-url> ai-cluster-v2
cd ai-cluster-v2

# Create your .env from the template
cp .env.example .env
```

### Step 2: Set up authentication

The **opencode-go** provider is pre-configured in `models.json` with its API key baked in. No additional setup needed — it works out of the box.

**Optional: Add Anthropic as a fallback**

If you also want Anthropic models available, edit `.env` and set:
```
ANTHROPIC_API_KEY=sk-ant-your-key-here
```

Or use Claude Pro/Max OAuth:
```bash
# Install Pi on host and log in
npm install -g @mariozechner/pi-coding-agent
pi  # type /login → select "Claude Pro/Max"
# PI_AUTH_DIR=~/.pi/agent is already set in .env
```

Pi stores OAuth tokens in `~/.pi/agent/auth.json` and auto-refreshes them. The Docker container mounts this directory read-only.

### Step 3: Build and start

```bash
# Make scripts executable (first time only)
chmod +x scripts/*.sh

# Run the setup script (checks Docker, validates .env)
./scripts/setup.sh

# Build and start all containers
./scripts/start.sh
```

### Step 4: Use it

Open **http://localhost:3000** in your browser.

- Select an agent in the sidebar (default: Orchestrator)
- Type a message and press Enter
- The Orchestrator will delegate to Developer/Reviewer/QA as needed
- Watch tool calls and streaming responses in real-time

### Direct API access

```bash
# List agents
curl http://localhost:8000/api/agents

# Send a message to the orchestrator (SSE stream)
curl -N http://localhost:8000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "implement a hello world API endpoint"}'

# Send a message directly to the developer
curl -N http://localhost:8000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "fix the failing test", "agent": "developer"}'

# Non-streaming response
curl http://localhost:8000/api/chat/direct \
  -H "Content-Type: application/json" \
  -d '{"message": "what files are in the project?", "agent": "orchestrator"}'

# Initialize/re-initialize sessions
curl -X POST http://localhost:8000/api/agents/init
```

## Project Structure

```
ai-cluster-v2/
├── docker-compose.yml          # Orchestrates all 3 containers
├── .env.example               # Template for environment variables
├── agents/                    # Agent workspace files
│   ├── orchestrator/
│   │   ├── AGENTS.md          # Instructions: how to delegate via acpx
│   │   └── SOUL.md            # Personality: calm project lead
│   ├── developer/
│   │   ├── AGENTS.md          # Instructions: code conventions, verification
│   │   └── SOUL.md            # Personality: methodical engineer
│   ├── reviewer/
│   │   ├── AGENTS.md          # Instructions: review checklist, severity levels
│   │   └── SOUL.md            # Personality: thorough reviewer
│   └── qa/
│       ├── AGENTS.md          # Instructions: test patterns, execution
│       └── SOUL.md            # Personality: meticulous tester
├── agent-runner/              # Node.js container: Pi + acpx + HTTP bridge
│   ├── Dockerfile
│   ├── package.json
│   ├── server.ts              # Express HTTP bridge wrapping acpx CLI
│   ├── init-sessions.sh       # Creates persistent sessions on startup
│   └── pi-config/
│       └── models.json        # Custom providers (opencode-go, alibaba, byteplus)
├── backend/                   # Python container: FastAPI
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── main.py                # FastAPI app with CORS, lifespan
│   ├── config.py              # Environment-based configuration
│   ├── routers/
│   │   ├── chat.py            # POST /api/chat (SSE streaming)
│   │   └── agents.py          # GET /api/agents, POST /api/agents/init
│   ├── services/
│   │   ├── acpx_client.py     # HTTP client for agent-runner bridge
│   │   └── session_manager.py # In-memory conversation tracking
│   └── models/
│       └── schemas.py         # Pydantic models
├── frontend/                  # Bun container: Next.js + ShadCN
│   ├── Dockerfile
│   ├── package.json
│   ├── next.config.ts         # Rewrites /api/* to backend
│   ├── tailwind.config.ts     # Custom agent colors
│   ├── components.json        # ShadCN config
│   └── src/
│       ├── app/
│       │   ├── layout.tsx
│       │   ├── page.tsx
│       │   └── globals.css    # ShadCN CSS variables (dark mode)
│       ├── components/
│       │   ├── chat.tsx       # Main chat component
│       │   ├── message-list.tsx
│       │   ├── message-input.tsx
│       │   └── agent-status.tsx  # Sidebar with agent indicators
│       ├── lib/
│       │   ├── api.ts         # SSE client, agent config
│       │   └── utils.ts      # cn() helper
│       └── types/
│           └── index.ts
└── scripts/
    ├── setup.sh               # First-time setup
    └── start.sh               # Build + start + health check
```

## How It Works (Based on Real Docs)

### Pi Authentication

Pi supports two auth methods (from [providers docs](https://shittycodingagent.ai/docs/latest/providers)):

1. **API keys**: Set `ANTHROPIC_API_KEY` env var. Simple, works everywhere.
2. **OAuth subscription**: Run `/login` in Pi interactive mode, select "Claude Pro/Max". Tokens stored in `~/.pi/agent/auth.json`, auto-refreshed. Third-party harness usage draws from "extra usage" and is billed per token.

### acpx Session Persistence

From the [acpx README](https://github.com/openclaw/acpx):

- **Persistent sessions**: Multi-turn conversations survive across invocations, scoped per repo
- **Named sessions**: `acpx pi -s developer "..."` for parallel workstreams
- **Crash reconnect**: Dead agent processes detected and sessions reloaded via ACP `session/load`
- **Session ensure**: Idempotent — returns existing session or creates one
- `--ttl 0` keeps the queue owner alive indefinitely

### ACP Protocol

From [agentclientprotocol.com](https://agentclientprotocol.com/protocol/session-setup):

- `session/new` — create a new session
- `session/resume` — reconnect to existing session without replaying history
- `session/load` — reconnect and replay conversation history
- `session/prompt` — send a user message
- `session/cancel` — cancel current operation
- `session/close` — close session (history preserved on disk)

### Inter-Agent Communication

The Orchestrator delegates via `acpx pi` commands using Pi's `exec` tool. This is the documented pattern for agent-to-agent communication in the Pi/acpx ecosystem. Each agent's AGENTS.md includes the exact `acpx` commands to reach the other agents.

## Customization

### Change the model

Edit `.env`:
```
# opencode-go models (pre-configured, no extra API key needed)
PI_MODEL=opencode-go/glm-5.1
PI_MODEL=opencode-go/kimi-k2.6
PI_MODEL=opencode-go/mimo-v2-pro
PI_MODEL=opencode-go/qwen3.6-plus

# alibaba-coding-plan models
PI_MODEL=alibaba-coding-plan/qwen3.6-plus

# byteplus models
PI_MODEL=byteplus/bytedance-seed-code

# Anthropic (requires ANTHROPIC_API_KEY)
PI_MODEL=anthropic/claude-sonnet-4-6
```

### Point agents at your project

Set `PROJECT_DIR` in `.env` to mount a different codebase:
```
PROJECT_DIR=~/my-actual-project
```

The agents will work in `/workspace` inside the container, which maps to your project.

### Modify agent behavior

Edit the `AGENTS.md` and `SOUL.md` files in `agents/<name>/`. These are loaded by Pi at session start and define the agent's role, rules, and personality. Rebuild after changes:

```bash
docker compose build agent-runner && docker compose up -d agent-runner
```

### Add more agents

1. Create `agents/newagent/AGENTS.md` and `agents/newagent/SOUL.md`
2. Add the agent name to the `AGENTS` array in `agent-runner/server.ts`
3. Add the agent config to `AGENT_CONFIG` in `frontend/src/lib/api.ts`
4. Rebuild: `docker compose build && docker compose up -d`

## Troubleshooting

### Container won't start

```bash
# Check logs
docker compose logs agent-runner
docker compose logs backend
docker compose logs frontend

# Rebuild from scratch
docker compose down -v
docker compose build --no-cache
docker compose up -d
```

### Authentication errors

- API key: Verify `ANTHROPIC_API_KEY` is set in `.env`
- OAuth: Verify `~/.pi/agent/auth.json` exists on host and `PI_AUTH_DIR` is set in `.env`
- Test auth: `docker compose exec agent-runner pi -p "hello" --mode print`

### Agent sessions not persisting

acpx session state is in the `acpx-sessions` Docker volume. It survives container restarts but not `docker compose down -v`. To reset sessions:

```bash
# Reset sessions (deletes conversation history)
docker compose down
docker volume rm ai-cluster-v2_acpx-sessions
docker compose up -d
```

### Port conflicts

If ports 3000, 3001, or 8000 are in use, edit `docker-compose.yml` to change the host port mappings:
```yaml
ports:
  - "3002:3000"  # frontend
  - "3003:3001"  # agent-runner
  - "8001:8000"  # backend
```

## Commands Reference

```bash
# Start
./scripts/start.sh

# Stop
docker compose down

# View logs
docker compose logs -f

# View logs for one service
docker compose logs -f agent-runner

# Restart a service
docker compose restart backend

# Shell into agent-runner
docker compose exec agent-runner bash

# Send a test prompt via acpx directly
docker compose exec agent-runner acpx pi -s orchestrator "hello"

# Check agent session status
docker compose exec agent-runner acpx pi -s orchestrator status

# List sessions
docker compose exec agent-runner acpx pi sessions list

# Rebuild after code changes
docker compose build && docker compose up -d
```
