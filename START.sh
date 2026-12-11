#!/bin/bash
cd "$(dirname "$0")"
echo "═══════════════════════════════════════════════════════════"
echo "  PCHLI TARG BLOKHAUZ 3 — Web Server"
echo "═══════════════════════════════════════════════════════════"
echo ""
echo "Starting server on port 8002..."
echo ""
echo "Open in browser:"
echo "  http://localhost:8002/"
echo ""
echo "Press Ctrl+C to stop"
echo "═══════════════════════════════════════════════════════════"
echo ""

python3 -m http.server 8002
