#!/usr/bin/env bash
# Write KUBECONFIG_DATA to KUBECONFIG. Accepts raw YAML or base64.
set -euo pipefail

if [ -z "${KUBECONFIG_DATA:-}" ]; then
	echo "KUBECONFIG is not configured." >&2
	exit 1
fi

dest="${KUBECONFIG:-$HOME/.kube/config}"
mkdir -p "$(dirname "$dest")"

if printf '%s' "$KUBECONFIG_DATA" | grep -q 'apiVersion:'; then
	printf '%s\n' "$KUBECONFIG_DATA" >"$dest"
else
	printf '%s' "$KUBECONFIG_DATA" | base64 -d >"$dest"
fi
chmod 600 "$dest"
