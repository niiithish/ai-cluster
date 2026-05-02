FROM oven/bun:1

# Install system dependencies for Pi (git, libatomic for node, etc.)
RUN apt-get update && \
    apt-get install -y --no-install-recommends git curl ca-certificates libatomic1 && \
    rm -rf /var/lib/apt/lists/*

# Install acpx globally via bun (works fine, unlike Pi which has @smithy issues)
RUN bun add -g acpx@latest pi-acp@latest

# acpx uses npx to spawn pi-acp, but bun image has no npx.
# Create a shim that just executes the globally installed binary.
# npx pi-acp@^0.0.26 → runs pi-acp with remaining args
RUN printf '#!/bin/sh\nPKG="$1"\nshift\nexec /usr/local/bin/pi-acp "$@"\n' > /usr/local/bin/npx && chmod +x /usr/local/bin/npx

# Create agent workspaces directory
RUN mkdir -p /workspaces/{orchestrator,developer,reviewer,qa} \
    /root/.pi/agent \
    /root/.acpx

# Copy Pi custom models config (opencode-go provider, etc.)
# This is the fallback — the host ~/.pi/agent volume mount will override it
# at runtime if PI_AUTH_DIR is set. We also place it at /app/models.json
# so the init script can copy it if the mount shadows the baked-in copy.
COPY agent-runner/pi-config/models.json /app/models.json

# Copy agent workspace files
COPY agents/ /workspaces/

# Copy the HTTP bridge server
WORKDIR /app
COPY agent-runner/package.json agent-runner/tsconfig.json ./
RUN bun install
COPY agent-runner/server.ts ./

# Copy init script
COPY agent-runner/init-sessions.sh /app/init-sessions.sh
RUN chmod +x /app/init-sessions.sh

# Expose the HTTP bridge port
EXPOSE 3001

# Init sessions then start the bridge
CMD ["/bin/bash", "-c", "/app/init-sessions.sh && bun run server.ts"]
