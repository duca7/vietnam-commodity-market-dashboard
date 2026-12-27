#!/bin/sh
set -eu
umask 077
while true; do
    name="/backups/pulse-$(date -u +%Y%m%dT%H%M%SZ).dump"
    pg_dump --format=custom --file="$name.partial"
    pg_restore --list "$name.partial" >/dev/null
    mv "$name.partial" "$name"
    find /backups -name 'pulse-*.dump' -type f -mtime +7 -delete
    sleep 86400
done
