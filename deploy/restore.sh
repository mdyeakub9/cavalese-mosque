#!/usr/bin/env bash
# Restore a backup file into the running database. THIS REPLACES ALL CURRENT DATA.
#   ./restore.sh backups/mosque-2026-12-01_0315.sql.gz
set -euo pipefail
cd "$(dirname "$0")"
set -a; source .env; set +a
[[ -f "${1:-}" ]] || { echo "usage: $0 <backup.sql.gz>"; exit 1; }
read -r -p "This will replace ALL data in $POSTGRES_DB. Type 'yes' to continue: " ok
[[ "$ok" == "yes" ]] || exit 1
docker compose stop api
docker compose exec -T db psql -U "$POSTGRES_USER" -d postgres -c "DROP DATABASE IF EXISTS \"$POSTGRES_DB\";" -c "CREATE DATABASE \"$POSTGRES_DB\";"
gunzip -c "$1" | docker compose exec -T db psql -q -U "$POSTGRES_USER" -d "$POSTGRES_DB"
docker compose start api
echo "Restored $1"
