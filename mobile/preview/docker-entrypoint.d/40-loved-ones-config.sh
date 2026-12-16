#!/bin/sh
set -eu

API_BASE_URL="${API_BASE_URL:-}"
DATA_SOURCE="${DATA_SOURCE:-}"

if [ "$DATA_SOURCE" != "api" ] && [ "$DATA_SOURCE" != "preview" ]; then
	DATA_SOURCE=""
fi

case "$API_BASE_URL" in
	http://*|https://*) ;;
	*) API_BASE_URL="" ;;
esac

if printf '%s' "$API_BASE_URL" | grep -q '[[:space:]"\\<>]'; then
	API_BASE_URL=""
fi

cat > /tmp/loved-ones-config.js <<EOF
window.__LOVED_ONES_CONFIG__ = {
  apiBaseUrl: "${API_BASE_URL}",
  dataSource: "${DATA_SOURCE}"
};
EOF
chmod 644 /tmp/loved-ones-config.js
