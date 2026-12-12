# syntax=docker/dockerfile:1

FROM node:22-bookworm-slim AS build
WORKDIR /src
COPY package.json package-lock.json ./
RUN npm ci
COPY preview/package.json preview/package-lock.json ./preview/
RUN npm ci --prefix preview
COPY . .
ARG VITE_API_BASE_URL=
ARG VITE_DATA_SOURCE=
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL \
	VITE_DATA_SOURCE=$VITE_DATA_SOURCE
RUN npm run build --prefix preview

FROM nginxinc/nginx-unprivileged:1.27-alpine
COPY preview/nginx.conf /etc/nginx/conf.d/default.conf
COPY preview/docker-entrypoint.d/40-loved-ones-config.sh /docker-entrypoint.d/40-loved-ones-config.sh
COPY --from=build /src/preview/dist /usr/share/nginx/html
USER root
RUN apk add --no-cache wget \
	&& chmod 755 /docker-entrypoint.d/40-loved-ones-config.sh \
	&& chown -R nginx:nginx /usr/share/nginx/html /docker-entrypoint.d/40-loved-ones-config.sh
USER nginx
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
	CMD wget -q -O /dev/null http://127.0.0.1:8080/healthz || exit 1
