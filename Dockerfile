# syntax=docker/dockerfile:1

FROM node:22-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-bookworm-slim AS build
WORKDIR /app
RUN apt-get update \
	&& apt-get install -y --no-install-recommends openssl ca-certificates \
	&& rm -rf /var/lib/apt/lists/*
ENV DATABASE_URL="postgresql://loved:loved@127.0.0.1:5432/loved_ones"
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npx prisma generate \
	&& npm run build \
	&& npm prune --omit=dev \
	&& npm install --omit=dev --no-save --no-package-lock prisma@5.22.0

FROM node:22-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production \
	HOST=0.0.0.0 \
	PORT=3000 \
	HOME=/tmp
RUN apt-get update \
	&& apt-get install -y --no-install-recommends ca-certificates openssl \
	&& rm -rf /var/lib/apt/lists/* \
	&& groupadd --system --gid 1001 app \
	&& useradd --system --uid 1001 --gid 1001 --home-dir /tmp --shell /usr/sbin/nologin app
COPY --from=build --chown=app:app /app/build ./build
COPY --from=build --chown=app:app /app/node_modules ./node_modules
COPY --from=build --chown=app:app /app/package.json ./package.json
COPY --from=build --chown=app:app /app/prisma ./prisma
COPY --chown=app:app scripts/migrate.sh /app/migrate.sh
COPY --chown=app:app scripts/wait-for-database.mjs /app/wait-for-database.mjs
RUN chmod 755 /app/migrate.sh
USER app
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
	CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/api/health').then((r)=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "build"]
