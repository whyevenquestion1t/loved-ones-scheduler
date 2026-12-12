#!/bin/sh
set -eu

if [ "${WAIT_FOR_DATABASE:-false}" = "true" ]; then
	node /app/wait-for-database.mjs
fi

cd /app
exec ./node_modules/.bin/prisma migrate deploy
