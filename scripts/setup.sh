#!/bin/bash
# setup.sh — First-time setup for AI Cluster v2 on Mac
set -e

echo "=== AI Cluster v2 Setup ==="
echo ""

# Check Docker
if ! command -v docker &>/dev/null; then
  echo "ERROR: Docker is not installed."
  echo "Install Docker Desktop: https://docs.docker.com/desktop/install/mac/"
  exit 1
fi

if ! docker info &>/dev/null; then
  echo "ERROR: Docker is not running. Start Docker Desktop first."
  exit 1
fi

echo "Docker: OK"

# Check for .env
if [ ! -f .env ]; then
  echo ""
  echo "No .env file found. Creating from .env.example..."
  cp .env.example .env
  echo ""
  echo "IMPORTANT: Edit .env and set your ANTHROPIC_API_KEY or configure OAuth."
  echo "  Option 1 (API key): Set ANTHROPIC_API_KEY=sk-ant-... in .env"
  echo "  Option 2 (OAuth):   Run 'pi' on your host, use /login, then set PI_AUTH_DIR=~/.pi/agent in .env"
  echo ""
  read -p "Press Enter to open .env in your editor, or Ctrl+C to exit..." _
  ${EDITOR:-nano} .env
fi

# Check for auth
if grep -q "sk-ant-YOUR_KEY" .env 2>/dev/null || grep -q "ANTHROPIC_API_KEY=$" .env 2>/dev/null; then
  echo ""
  echo "WARNING: ANTHROPIC_API_KEY is not set in .env"
  echo "The agents will not be able to authenticate."
  echo ""
  read -p "Continue anyway? (y/N) " -n 1 -r
  echo
  if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    exit 1
  fi
fi

echo ""
echo "Setup complete! Run: ./scripts/start.sh"
