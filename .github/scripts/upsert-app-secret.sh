#!/usr/bin/env bash
# Merge non-empty environment variables into a Kubernetes secret without printing values.
set -euo pipefail

namespace="${NAMESPACE:?}"
name="${SECRET_NAME:?}"

if [ "$#" -eq 0 ]; then
	echo "usage: NAMESPACE=... SECRET_NAME=... $0 KEY [KEY...]" >&2
	exit 2
fi

python3 - "$@" <<'PY'
import base64
import json
import os
import subprocess
import sys
import tempfile

namespace = os.environ["NAMESPACE"]
name = os.environ["SECRET_NAME"]
keys = sys.argv[1:]
existing = {}

lookup = subprocess.run(
    ["kubectl", "-n", namespace, "get", "secret", name, "-o", "json"],
    check=False,
    capture_output=True,
    text=True,
)
if lookup.returncode == 0:
    data = json.loads(lookup.stdout).get("data") or {}
    for key, value in data.items():
        existing[key] = base64.b64decode(value).decode()

changed = False
for key in keys:
    value = os.environ.get(key, "")
    if value:
        existing[key] = value
        changed = True

if not changed and lookup.returncode != 0:
    print(f"No {name} keys were set. Leaving the secret absent.")
    raise SystemExit(0)

if not existing:
    print(f"Secret {name} has no keys to write.")
    raise SystemExit(0)

cmd = [
    "kubectl",
    "-n",
    namespace,
    "create",
    "secret",
    "generic",
    name,
    "--dry-run=client",
    "-o",
    "yaml",
]
for key, value in existing.items():
    cmd.extend(["--from-literal", f"{key}={value}"])

try:
    rendered = subprocess.run(cmd, check=True, capture_output=True, text=True)
except subprocess.CalledProcessError:
    print("kubectl could not render the secret.", file=sys.stderr)
    raise SystemExit(1)

with tempfile.NamedTemporaryFile("w", delete=False) as handle:
    handle.write(rendered.stdout)
    path = handle.name
try:
    os.chmod(path, 0o600)
    applied = subprocess.run(
        ["kubectl", "apply", "-f", path],
        check=False,
        capture_output=True,
        text=True,
    )
finally:
    os.remove(path)

if applied.returncode != 0:
    print("kubectl could not apply the secret.", file=sys.stderr)
    raise SystemExit(applied.returncode)

print(f"Updated secret {name} in namespace {namespace}.")
PY
