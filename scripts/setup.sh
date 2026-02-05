#!/bin/bash
set -e

echo ""
echo "⚡ Kickstart — Full Setup"
echo "========================="
echo ""

# 1. Environment file
if [ ! -f .env ]; then
  echo "📄 Creating .env from .env.example..."
  cp .env.example .env
  echo "   ✅ .env created (edit it to change defaults)"
else
  echo "📄 .env already exists, skipping"
fi

# 2. Install dependencies
echo ""
echo "📦 Installing dependencies..."
pnpm install

# 3. Start containers
echo ""
echo "🐳 Starting MySQL + Redis..."
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d

# 4. Wait for MySQL to be ready
echo ""
echo "⏳ Waiting for MySQL to be healthy..."
RETRIES=30
until docker compose exec -T db mysqladmin ping -h localhost -u root -prootpassword --silent 2>/dev/null; do
  RETRIES=$((RETRIES - 1))
  if [ $RETRIES -le 0 ]; then
    echo "   ❌ MySQL didn't start in time. Check: docker compose logs db"
    exit 1
  fi
  sleep 1
done
echo "   ✅ MySQL is ready"

# 5. Run migrations
echo ""
echo "🗄️  Running database migrations..."
pnpm db:migrate

# 6. Seed database
echo ""
echo "🌱 Seeding database..."
pnpm db:seed

# 7. Done
echo ""
echo "========================================="
echo "🎉 Setup complete! Run 'pnpm dev' to start"
echo ""
echo "   Web:   http://localhost:5173"
echo "   API:   http://localhost:3000"
echo "   Admin: http://localhost:5173/admin"
echo ""
echo "   Login: admin@example.com / admin123"
echo "========================================="
echo ""
