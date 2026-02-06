#!/bin/sh
set -e

echo "=========================================="
echo "Lovart Docker Container Starting..."
echo "=========================================="

# Wait for database to be ready (if DATABASE_URL is provided)
if [ -n "$DATABASE_URL" ]; then
  echo "Waiting for database connection..."

  # Extract host from DATABASE_URL
  # Format: postgresql://user:pass@host:port/db
  DB_HOST=$(echo "$DATABASE_URL" | sed -n 's/.*@\([^:]*\):.*/\1/p')
  DB_PORT=$(echo "$DATABASE_URL" | sed -n 's/.*:\([0-9]*\)\/.*/\1/p')

  if [ -z "$DB_PORT" ]; then
    DB_PORT="5432"
  fi

  # Try to connect to database with timeout
  TIMEOUT=30
  ELAPSED=0
  while [ $ELAPSED -lt $TIMEOUT ]; do
    if nc -z "$DB_HOST" "$DB_PORT" 2>/dev/null; then
      echo "Database is ready!"
      break
    fi
    echo "Waiting for database... ($ELAPSED/$TIMEOUT)"
    sleep 2
    ELAPSED=$((ELAPSED + 2))
  done

  if [ $ELAPSED -ge $TIMEOUT ]; then
    echo "ERROR: Database connection timeout after ${TIMEOUT}s"
    exit 1
  fi

  # Run Prisma migrations
  echo "Running Prisma migrations..."
  npx prisma migrate deploy || {
    echo "WARNING: Migration failed, attempting to push schema..."
    npx prisma db push --accept-data-loss || {
      echo "ERROR: Database setup failed"
      exit 1
    }
  }
  echo "Database migrations completed!"
else
  echo "WARNING: No DATABASE_URL provided, skipping database setup"
fi

# Generate Prisma Client (ensure it's up to date)
echo "Ensuring Prisma Client is generated..."
npx prisma generate

echo "=========================================="
echo "Starting Lovart application..."
echo "=========================================="

# Execute the main command
exec "$@"
