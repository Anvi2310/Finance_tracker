#!/bin/bash
echo "🛑 Stopping FinTrack Platform..."
pkill -f "node src/index.js" 2>/dev/null
pkill -f "vite" 2>/dev/null
lsof -ti:4000 | xargs kill -9 2>/dev/null
lsof -ti:5173 | xargs kill -9 2>/dev/null
echo "✅ All processes stopped."
