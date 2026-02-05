#!/bin/bash
set -e

echo ""
echo "💣 Kickstart — Nuke Everything"
echo "=============================="
echo ""

# 1. Stop containers and remove volumes
echo "🐳 Stopping containers and wiping volumes..."
docker compose down -v 2>/dev/null || true
echo "   ✅ Containers stopped, volumes removed"

# 2. Remove node_modules
echo ""
echo "📦 Removing node_modules..."
rm -rf node_modules apps/api/node_modules apps/web/node_modules packages/shared/node_modules
echo "   ✅ node_modules removed"

# 3. Remove generated Prisma files
echo ""
echo "🗄️  Removing Prisma generated files..."
rm -rf apps/api/node_modules/.prisma
echo "   ✅ Prisma cache cleared"

# 5. Done
echo ""
echo "========================================="
echo "💀 Everything nuked. Run 'pnpm bootstrap' for a fresh start."
echo "========================================="
echo ""
