#!/usr/bin/env bash
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
chart="$root/deploy/helm/loved-ones"
kube_version="${KUBERNETES_VERSION:-1.31.0}"

helm lint "$chart"
helm lint "$chart" -f "$chart/values-prod.yaml"
helm lint "$chart" -f "$chart/values-preview.yaml"

validate() {
	local name="$1"
	shift
	helm template "$name" "$chart" "$@" | kubeconform -strict -summary -kubernetes-version "$kube_version"
}

validate loved-ones
validate loved-ones-prod -f "$chart/values-prod.yaml"
validate loved-ones-preview \
	-f "$chart/values-preview.yaml" \
	--set-string previewEnv.prNumber=42 \
	--set previewEnv.domain=preview.example.com

echo "Helm charts and Kubernetes manifests are valid."
