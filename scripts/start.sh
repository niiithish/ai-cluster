#!/bin/bash
# start.sh — Build and start AI Cluster v2
set -e

echo "=== Starting AI Cluster v2 ==="

# Load .env if present
if [ -f .env ]; then
  set -a
  source .env
  set +a
fi

# Build containers
echo "Building containers..."
docker compose build

# Start services
echo "Starting services..."
docker compose up -d

# Wait for agent-runner to be healthy
echo "Waiting for agent-runner to be ready..."
timeout=60
while [ $timeout -gt 0 ]; do
  if curl -sf http://localhost:3001/health &>/dev/null; then
    echo "Agent runner is ready!"
    break
  fi
  timeout=$((timeout - 2))
  sleep 2
done

if [ $timeout -le 0 ]; then
  echo "WARNING: Agent runner did not become healthy in time."
  echo "Check logs: docker compose logs agent-runner"
fi

# Wait for backend
echo "Waiting for backend..."
timeout=30
while [ $timeout -gt 0 ]; do
  if curl -sf http://localhost:8000/health &>/dev/null; then
    echo "Backend is ready!"
    break
  fi
  timeout=$((timeout - 2))
  sleep 2
done

# Initialize agent sessions
echo "Initializing agent sessions..."
curl -sf -X POST http://localhost:8000/api/agents/init | python3 -m json.tool 2>/dev/null || echo "Session init may need a moment."

echo ""
echo "=== AI Cluster v2 is running ==="
echo ""
echo "  Frontend:  http://localhost:3000"
echo "  Backend:   http://localhost:8000"
echo "  Agents:    http://localhost:3001"
echo ""
echo "  View logs:   docker compose logs -f"
echo "  Stop:        docker compose down"
echo "  Restart:     docker compose restart"
echo ""
