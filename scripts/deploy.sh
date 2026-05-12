#!/bin/bash
# ============================================================
# ERP System - Deployment Script
# ============================================================
# هذا السكريبت يبني وينشر النظام تلقائياً على Vercel + Railway
# ============================================================

set -e

echo "🚀 ERP System Deployment"
echo "========================"

# التحقق من وجود المتطلبات
command -v git >/dev/null 2>&1 || { echo "❌ git غير مثبت"; exit 1; }
command -v node >/dev/null 2>&1 || { echo "❌ node غير مثبت"; exit 1; }

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT_DIR"

# 1. بناء الـ Frontend
echo ""
echo "📦 Building Frontend..."
cd frontend
npm install --silent
npm run build
echo "✅ Frontend built successfully"

# 2. تجهيز الـ Backend
echo ""
echo "📦 Preparing Backend..."
cd ../backend
npm install --silent --production
echo "✅ Backend dependencies installed"

# 3. تهيئة Git إذا لم يكن موجوداً
if [ ! -d "$ROOT_DIR/.git" ]; then
  echo ""
  echo "📝 Initializing Git repository..."
  cd "$ROOT_DIR"
  git init
  git add .
  git commit -m "Initial ERP production deployment"
  git branch -M main
  echo ""
  echo "⚠️  أنشئ مستودع على GitHub ثم شغّل:"
  echo "   git remote add origin https://github.com/your-username/erp-system.git"
  echo "   git push -u origin main"
  echo ""
  echo "ثم اذهب إلى:"
  echo "   Vercel → https://vercel.com/new"
  echo "   Railway → https://railway.app/new"
  echo ""
  echo "لمزيد من التفاصيل: cat DEPLOY.md"
fi

echo ""
echo "✅ All set! Follow the instructions in DEPLOY.md"
echo ""
echo "روابط سريعة:"
echo "  GitHub:  https://github.com/new"
echo "  Vercel:  https://vercel.com/new"
echo "  Railway: https://railway.app/new"
