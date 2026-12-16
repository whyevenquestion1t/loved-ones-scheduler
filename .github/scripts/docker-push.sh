#!/usr/bin/env bash
# GHCR often refuses the first manifest write for a new package after the
# layers upload. A short retry publishes the same image.
set -euo pipefail

image="${1:?image}"
attempts="${PUSH_ATTEMPTS:-5}"
pause="${PUSH_PAUSE_SECONDS:-20}"

attempt=1
while true; do
	if docker push "$image"; then
		exit 0
	fi
	if [ "$attempt" -ge "$attempts" ]; then
		echo "docker push failed after ${attempts} attempts: ${image}" >&2
		exit 1
	fi
	echo "docker push attempt ${attempt} failed for ${image}. Retrying in ${pause}s."
	attempt=$((attempt + 1))
	sleep "$pause"
done
