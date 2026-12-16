#!/usr/bin/env bash
set -euo pipefail

marker="<!-- loved-ones-preview -->"
body_file="${1:?comment body file}"
pr="${PR_NUMBER:?}"
repo="${GITHUB_REPOSITORY:?}"

if ! grep -q "$marker" "$body_file"; then
	printf '\n%s\n' "$marker" >>"$body_file"
fi

comment_id="$(
	gh api --paginate "repos/${repo}/issues/${pr}/comments" \
		--jq ".[] | select(.body | contains(\"${marker}\")) | .id" | head -n 1 || true
)"

if [ -n "$comment_id" ]; then
	gh api --method PATCH "repos/${repo}/issues/comments/${comment_id}" \
		-f body="$(cat "$body_file")" >/dev/null
else
	gh api --method POST "repos/${repo}/issues/${pr}/comments" \
		-f body="$(cat "$body_file")" >/dev/null
fi
