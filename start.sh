#!/bin/bash

# FinTrack Platform - Start Script
# Kills any existing processes and starts fresh

echo "🛑 Stopping any existing processes..."
pkill -f "node src/index.js" 2>/dev/null
pkill -f "vite" 2>/dev/null
pkill -f "nodemon" 2>/dev/null
lsof -ti:4000 | xargs kill -9 2>/dev/null
lsof -ti:5173 | xargs kill -9 2>/dev/null
sleep 2

SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"

echo ""
echo "🚀 Starting FinTrack Backend on port 4000..."
cd "$SCRIPT_DIR/backend"
nohup node src/index.js > /tmp/fintrack-backend.log 2>&1 &
BACKEND_PID=$!
echo "   Backend PID: $BACKEND_PID"

sleep 3

# Verify backend started
if curl -s --connect-timeout 3 http://127.0.0.1:4000/api/health > /dev/null 2>&1; then
  echo "   ✅ Backend running at http://localhost:4000"
else
  echo "   ❌ Backend failed to start! Check /tmp/fintrack-backend.log"
  cat /tmp/fintrack-backend.log
  exit 1
fi

echo ""
echo "🎨 Starting FinTrack Frontend on port 5173..."
cd "$SCRIPT_DIR/frontend"
nohup npm run dev -- --host 127.0.0.1 > /tmp/fintrack-frontend.log 2>&1 &
FRONTEND_PID=$!
echo "   Frontend PID: $FRONTEND_PID"

sleep 4

# Verify frontend started
if curl -s --connect-timeout 3 http://127.0.0.1:5173 > /dev/null 2>&1; then
  echo "   ✅ Frontend running at http://localhost:5173"
else
  echo "   ❌ Frontend failed to start! Check /tmp/fintrack-frontend.log"
  cat /tmp/fintrack-frontend.log
  exit 1
fi

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  ✅ FinTrack Platform is running!"
echo ""
echo "  🌐 Open in browser: http://localhost:5173"
echo ""
echo "  Logs:"
echo "    Backend:  /tmp/fintrack-backend.log"
echo "    Frontend: /tmp/fintrack-frontend.log"
echo ""
echo "  To stop: ./stop.sh"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# Open in browser (macOS)
open http://localhost:5173 2>/dev/null || true
