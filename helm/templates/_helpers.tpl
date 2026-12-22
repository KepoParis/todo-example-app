{{- define "app.name" -}}
{{- default .Chart.Name .Values.nameOverride | trunc 63 | trimSuffix "-" }}
{{- end }}

{{- define "app.fullname" -}}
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

{{- define "app.labels" -}}
helm.sh/chart: {{ printf "%s-%s" .Chart.Name .Chart.Version | replace "+" "_" | trunc 63 | trimSuffix "-" }}
app.kubernetes.io/name: {{ include "app.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
{{- end }}

{{/* Selector labels for one component. Usage: include "app.selectorLabels" (list . "server") */}}
{{- define "app.selectorLabels" -}}
{{- $root := index . 0 }}
app.kubernetes.io/name: {{ include "app.name" $root }}
app.kubernetes.io/instance: {{ $root.Release.Name }}
app.kubernetes.io/component: {{ index . 1 }}
{{- end }}

{{/* Image reference for one component. Usage: include "app.image" (list . .Values.server.image) */}}
{{- define "app.image" -}}
{{- $root := index . 0 }}
{{- $image := index . 1 }}
{{- printf "%s:%s" $image.repository (coalesce $image.tag $root.Values.imageTag $root.Chart.AppVersion | toString) }}
{{- end }}

{{- define "app.serverName" -}}
{{- printf "%s-server" (include "app.fullname" .) | trunc 63 | trimSuffix "-" }}
{{- end }}

{{- define "app.webName" -}}
{{- printf "%s-web" (include "app.fullname" .) | trunc 63 | trimSuffix "-" }}
{{- end }}

{{/* CNPG names its services <cluster>-rw/-ro/-r and its app user Secret <cluster>-app. */}}
{{- define "app.cnpgClusterName" -}}
{{- printf "%s-db" (include "app.fullname" .) | trunc 50 | trimSuffix "-" }}
{{- end }}

{{/* DATABASE_URL, read from the CNPG app Secret or from database.external. */}}
{{- define "app.databaseUrlEnv" -}}
- name: DATABASE_URL
  valueFrom:
    secretKeyRef:
{{- if .Values.database.cnpg.enabled }}
      name: {{ include "app.cnpgClusterName" . }}-app
      key: uri
{{- else }}
      name: {{ required "database.external.existingSecret is required when database.cnpg.enabled is false" .Values.database.external.existingSecret }}
      key: {{ .Values.database.external.uriKey }}
{{- end }}
{{- end }}
