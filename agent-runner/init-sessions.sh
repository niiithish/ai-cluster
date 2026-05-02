#!/bin/bash
# Initialize persistent acpx sessions for all 4 agents.
# This runs once at container startup to create the session records.
# Sessions persist across prompts — acpx reconnects automatically on subsequent calls.

set -e

echo "Initializing acpx sessions..."

# Symlink Pi binary from host's mounted Node.js installation.
# This avoids the broken npm install of @mariozechner/pi-coding-agent inside Docker
# (known issue: @smithy/node-config-provider@^4.3.14 doesn't exist on npm registry).
if [ -f /host-node/bin/pi ]; then
  ln -sf /host-node/bin/pi /usr/local/bin/pi
  ln -sf /host-node/bin/node /usr/local/bin/node
  echo "Linked Pi from host: $(pi --version 2>/dev/null || echo 'version check failed')"
else
  echo "ERROR: Host Pi binary not found at /host-node/bin/pi"
  echo "Make sure NODE_DIR in .env points to your Node.js installation with Pi."
  exit 1
fi

# Seed isolated Pi config with models.json and settings.json.
# These live in a Docker volume (pi-agent-config) — completely isolated from host.
if [ ! -f /root/.pi/agent/models.json ]; then
  echo "Seeding isolated Pi config (first run)..."
  cp /app/models.json /root/.pi/agent/models.json
fi

MODEL="${PI_MODEL:-opencode-go/deepseek-v4-flash}"

# Create settings.json with the correct model — overrides any host leakage
cat > /root/.pi/agent/settings.json << SETTINGS_EOF
{
  "defaultProvider": "opencode-go",
  "defaultModel": "${MODEL#opencode-go/}",
  "packages": []
}
SETTINGS_EOF

echo "Pi model configured: opencode-go/${MODEL#opencode-go/}"
echo "Available custom providers in models.json:"
cat /root/.pi/agent/models.json | grep -o '"[^"]*":' | head -20

# Create sessions for each agent scoped to their workspace directory.
# --ttl 0 keeps the queue owner alive indefinitely.
# sessions ensure is idempotent — safe to run on every startup.

MODEL="${PI_MODEL:-opencode-go/deepseek-v4-flash}"

for agent in orchestrator developer reviewer qa; do
  echo "Creating session for: $agent"
  (cd /workspaces/$agent && acpx pi sessions new --name $agent 2>/dev/null) || {
    echo "Warning: Could not create session for $agent, trying ensure..."
    (cd /workspaces/$agent && acpx pi sessions ensure --name $agent 2>/dev/null) || {
      echo "Warning: Could not create/ensure session for $agent"
    }
  }
done

echo "Sessions initialized."
