{{- define "loved-ones.name" -}}
{{- default .Chart.Name .Values.nameOverride | trunc 63 | trimSuffix "-" }}
{{- end }}

{{- define "loved-ones.fullname" -}}
{{- if .Values.fullnameOverride }}
{{- .Values.fullnameOverride | trunc 63 | trimSuffix "-" }}
{{- else }}
{{- $name := default .Chart.Name .Values.nameOverride }}
{{- if contains $name .Release.Name }}
{{- .Release.Name | trunc 63 | trimSuffix "-" }}
{{- else }}
{{- printf "%s-%s" .Release.Name $name | trunc 63 | trimSuffix "-" }}
{{- end }}
{{- end }}
{{- end }}

{{- define "loved-ones.chart" -}}
{{- printf "%s-%s" .Chart.Name .Chart.Version | replace "+" "_" | trunc 63 | trimSuffix "-" }}
{{- end }}

{{- define "loved-ones.selectorLabels" -}}
app.kubernetes.io/name: {{ include "loved-ones.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
{{- end }}

{{- define "loved-ones.labels" -}}
helm.sh/chart: {{ include "loved-ones.chart" . }}
{{ include "loved-ones.selectorLabels" . }}
{{- if .Chart.AppVersion }}
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
{{- end }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
{{- with .Values.commonLabels }}
{{ toYaml . }}
{{- end }}
{{- end }}

{{- define "loved-ones.serviceAccountName" -}}
{{- if .Values.serviceAccount.create }}
{{- default (include "loved-ones.fullname" .) .Values.serviceAccount.name }}
{{- else }}
{{- default "default" .Values.serviceAccount.name }}
{{- end }}
{{- end }}

{{- define "loved-ones.apiName" -}}
{{- printf "%s-api" (include "loved-ones.fullname" .) | trunc 63 | trimSuffix "-" }}
{{- end }}

{{- define "loved-ones.webName" -}}
{{- printf "%s-web" (include "loved-ones.fullname" .) | trunc 63 | trimSuffix "-" }}
{{- end }}

{{- define "loved-ones.postgresName" -}}
{{- printf "%s-postgres" (include "loved-ones.fullname" .) | trunc 63 | trimSuffix "-" }}
{{- end }}

{{- define "loved-ones.postgresSecret" -}}
{{- include "loved-ones.postgresName" . }}
{{- end }}

{{- define "loved-ones.migrateName" -}}
{{- printf "%s-migrate" (include "loved-ones.fullname" .) | trunc 63 | trimSuffix "-" }}
{{- end }}

{{- define "loved-ones.imageTag" -}}
{{- $tag := index . 0 -}}
{{- $ctx := index . 1 -}}
{{- if $tag }}{{ $tag }}{{ else }}{{ $ctx.Chart.AppVersion }}{{ end }}
{{- end }}

{{- define "loved-ones.backendImage" -}}
{{- $tag := include "loved-ones.imageTag" (list .Values.backend.image.tag .) -}}
{{- printf "%s/%s/%s:%s" .Values.global.imageRegistry .Values.global.imageOwner .Values.backend.image.repository $tag -}}
{{- end -}}

{{- define "loved-ones.previewImage" -}}
{{- $tag := include "loved-ones.imageTag" (list .Values.previewWeb.image.tag .) -}}
{{- printf "%s/%s/%s:%s" .Values.global.imageRegistry .Values.global.imageOwner .Values.previewWeb.image.repository $tag -}}
{{- end -}}

{{- define "loved-ones.previewRouting" -}}
{{- if eq .Values.previewEnv.routing "split" -}}split{{- else -}}shared{{- end -}}
{{- end -}}

{{- define "loved-ones.scheme" -}}
{{- if .Values.ingress.tls.enabled -}}https{{- else -}}http{{- end -}}
{{- end -}}

{{- define "loved-ones.webHost" -}}
{{- if .Values.previewEnv.enabled -}}
pr-{{ .Values.previewEnv.prNumber }}.{{ .Values.previewEnv.domain }}
{{- else -}}
{{- .Values.ingress.previewHost -}}
{{- end -}}
{{- end -}}

{{- define "loved-ones.apiHost" -}}
{{- if .Values.previewEnv.enabled -}}
pr-{{ .Values.previewEnv.prNumber }}-api.{{ .Values.previewEnv.domain }}
{{- else -}}
{{- .Values.ingress.backendHost -}}
{{- end -}}
{{- end -}}

{{- define "loved-ones.webOrigin" -}}
{{- $host := include "loved-ones.webHost" . -}}
{{- if $host -}}
{{- printf "%s://%s" (include "loved-ones.scheme" .) $host -}}
{{- end -}}
{{- end -}}

{{- define "loved-ones.apiOrigin" -}}
{{- $host := include "loved-ones.apiHost" . -}}
{{- if $host -}}
{{- printf "%s://%s" (include "loved-ones.scheme" .) $host -}}
{{- end -}}
{{- end -}}

{{- define "loved-ones.publicAppUrl" -}}
{{- if .Values.backend.publicAppUrl -}}
{{- .Values.backend.publicAppUrl -}}
{{- else if .Values.previewEnv.enabled -}}
{{- include "loved-ones.webOrigin" . -}}
{{- else -}}
{{- include "loved-ones.apiOrigin" . -}}
{{- end -}}
{{- end -}}

{{- define "loved-ones.corsOrigins" -}}
{{- if .Values.backend.corsOrigins -}}
{{- .Values.backend.corsOrigins -}}
{{- else -}}
{{- $origins := list -}}
{{- $web := include "loved-ones.webOrigin" . -}}
{{- if and .Values.previewWeb.enabled $web -}}
{{- $origins = append $origins $web -}}
{{- end -}}
{{- $api := include "loved-ones.apiOrigin" . -}}
{{- if and $api (not (has $api $origins)) -}}
{{- $origins = append $origins $api -}}
{{- end -}}
{{- join "," $origins -}}
{{- end -}}
{{- end -}}

{{- define "loved-ones.previewApiBaseUrl" -}}
{{- if .Values.previewWeb.apiBaseUrl -}}
{{- .Values.previewWeb.apiBaseUrl -}}
{{- else if and .Values.previewEnv.enabled (eq (include "loved-ones.previewRouting" .) "shared") -}}
{{- include "loved-ones.webOrigin" . -}}
{{- else -}}
{{- include "loved-ones.apiOrigin" . -}}
{{- end -}}
{{- end -}}

{{- define "loved-ones.postgresUri" -}}
{{- printf "postgresql://%s:%s@%s:%v/%s?schema=public" .Values.postgresql.auth.username .Values.postgresql.auth.password (include "loved-ones.postgresName" .) .Values.postgresql.service.port .Values.postgresql.auth.database -}}
{{- end -}}

{{- define "loved-ones.backendEnv" -}}
- name: NODE_ENV
  value: production
- name: HOST
  value: 0.0.0.0
- name: PORT
  value: {{ .Values.backend.service.port | quote }}
- name: HOME
  value: /tmp
- name: PROTOCOL_HEADER
  value: x-forwarded-proto
- name: HOST_HEADER
  value: x-forwarded-host
- name: ORIGIN
  value: {{ include "loved-ones.publicAppUrl" . | quote }}
- name: PUBLIC_APP_URL
  value: {{ include "loved-ones.publicAppUrl" . | quote }}
- name: CORS_ORIGINS
  value: {{ include "loved-ones.corsOrigins" . | quote }}
- name: BODY_SIZE_LIMIT
  value: {{ .Values.backend.bodySizeLimit | quote }}
{{- if .Values.postgresql.enabled }}
- name: DATABASE_URL
  valueFrom:
    secretKeyRef:
      name: {{ include "loved-ones.postgresSecret" . }}
      key: uri
{{- end }}
{{- range $key, $value := .Values.backend.extraEnv }}
- name: {{ $key }}
  value: {{ $value | quote }}
{{- end }}
{{- end }}

{{- define "loved-ones.validate" -}}
{{- if and .Values.postgresql.enabled (contains "pre-install" .Values.migration.hooks) }}
{{- fail "migration.hooks must not include pre-install when postgresql.enabled is true. The bundled database does not exist during pre-install. Use post-install,pre-upgrade (see values-preview.yaml)." }}
{{- end }}
{{- if .Values.previewEnv.enabled }}
{{- if not .Values.previewEnv.domain }}
{{- fail "previewEnv.domain is required when previewEnv.enabled is true" }}
{{- end }}
{{- if eq (toString .Values.previewEnv.prNumber) "" }}
{{- fail "previewEnv.prNumber is required when previewEnv.enabled is true" }}
{{- end }}
{{- end }}
{{- end }}

{{- define "loved-ones.ingressAnnotations" -}}
{{- $ann := .Values.ingress.annotations | default dict -}}
{{- if and .Values.ingress.certManager.enabled (not (hasKey $ann "cert-manager.io/cluster-issuer")) -}}
{{- $_ := set $ann "cert-manager.io/cluster-issuer" .Values.ingress.certManager.clusterIssuer -}}
{{- end -}}
{{- with $ann }}
{{- toYaml . }}
{{- end }}
{{- end }}
