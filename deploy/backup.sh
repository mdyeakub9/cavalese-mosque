#!/usr/bin/env bash
# Nightly database backup. Keeps 30 days locally and (optionally) copies to a Hetzner Storage Box.
# Cron (as root):  15 3 * * * /opt/cavalese-mosque/deploy/backup.sh >> /var/log/mosque-backup.log 2>&1
# Optional: set STORAGE_BOX="u123456@u123456.your-storagebox.de" in deploy/.env (SSH key login, port 23).
set -euo pipefail
cd "$(dirname "$0")"
set -a; source .env; set +a

mkdir -p backups
file="backups/mosque-$(date +%Y-%m-%d_%H%M).sql.gz"
docker compose exec -T db pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --no-owner | gzip > "$file"
echo "$(date -Is) backup written: $file ($(du -h "$file" | cut -f1))"

find backups -name 'mosque-*.sql.gz' -mtime +30 -delete

if [[ -n "${STORAGE_BOX:-}" ]]; then
  rsync -az -e "ssh -p 23" backups/ "$STORAGE_BOX:mosque-backups/"
  echo "$(date -Is) copied to storage box"
fi
