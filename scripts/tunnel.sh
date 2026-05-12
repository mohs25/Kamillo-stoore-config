#!/bin/bash
# ============================================================
# ERP System - Quick Tunnel (تجربة فورية)
# ============================================================
# هذا السكريبت يشغل النظام محلياً ويعرضه على رابط مؤقت
# ============================================================

set -e

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
BACKEND_PORT=3000
FRONTEND_PORT=5173

echo "🌐 ERP System - Instant Tunnel"
echo "=============================="
echo ""

# قتل أي عمليات سابقة
echo "🛑 Stopping any existing processes..."
lsof -ti:$BACKEND_PORT 2>/dev/null | xargs kill -9 2>/dev/null || true
lsof -ti:$FRONTEND_PORT 2>/dev/null | xargs kill -9 2>/dev/null || true
sleep 1

# تشغيل Backend
echo "🚀 Starting Backend on port $BACKEND_PORT..."
cd "$ROOT_DIR/backend"
NODE_ENV=production node server.js &
BACKEND_PID=$!
sleep 2

# بناء وتشغيل Frontend
echo "🚀 Starting Frontend on port $FRONTEND_PORT..."
cd "$ROOT_DIR/frontend"
if [ ! -d "dist" ]; then
  npm run build --silent
fi
npx serve -s dist -l $FRONTEND_PORT --cors &
FRONTEND_PID=$!
sleep 2

# إنشاء tunnel عام
echo "🌍 Creating public tunnel..."
echo ""
npx localtunnel --port $FRONTEND_PORT &
TUNNEL_PID=$!
sleep 3

echo ""
echo "✅ System is running!"
echo "   Frontend: http://localhost:$FRONTEND_PORT"
echo "   Backend:  http://localhost:$BACKEND_PORT"
echo ""
echo "📋 Login: erp_admin / Erp@2024Admin!"
echo ""
echo "⚠️ tunnel URL سيظهر أعلاه (ابحث عن 'your url is:')"
echo ""
echo "للإيقاف: kill $BACKEND_PID $FRONTEND_PID $TUNNEL_PID"
echo "أو ارجع واضغط Ctrl+C"
echo ""

wait
