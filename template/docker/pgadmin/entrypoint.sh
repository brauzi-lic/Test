#!/bin/sh
# pgAdmin (libpq) ignores a password file unless it is private to its user, which a bind
# mount can't guarantee. So write it at startup, then hand over to pgAdmin's own
# entrypoint. These are the local-only credentials from docker-compose.yml.
set -e
printf '%s\n' 'postgres:5432:*:minda:minda' > /var/lib/pgadmin/pgpass
chmod 600 /var/lib/pgadmin/pgpass
exec /entrypoint.sh "$@"
