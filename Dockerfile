# syntax=docker/dockerfile:1.7
# ─── Étape 1 : dépendances ────────────────────────────────────────────────────
FROM node:22-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json prisma.config.ts ./
COPY prisma ./prisma
# Le secret « ca » (facultatif) permet de construire derrière un proxy d'entreprise TLS.
RUN --mount=type=cache,target=/root/.npm --mount=type=secret,id=ca,required=false \
    if [ -f /run/secrets/ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/ca npm_config_cafile=/run/secrets/ca; fi; \
    npm ci --ignore-scripts && npx prisma generate

# ─── Étape 2 : build ──────────────────────────────────────────────────────────
FROM node:22-bookworm-slim AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
COPY --from=deps /app/src/generated ./src/generated
# Valeurs factices uniquement pour la compilation ; les vraies sont fournies à l'exécution.
RUN DATABASE_URL=postgresql://build:build@localhost:5432/build \
    ENCRYPTION_KEY=0000000000000000000000000000000000000000000000000000000000000000 \
    SIGNING_SECRET=build-time-placeholder-secret-0000000000 \
    npm run build

# ─── Étape 3 : exécution (image minimale, utilisateur non root) ───────────────
FROM node:22-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
RUN groupadd --system --gid 1001 kairn && useradd --system --uid 1001 --gid kairn kairn \
    && apt-get update && apt-get install -y --no-install-recommends curl && rm -rf /var/lib/apt/lists/*
COPY --from=build --chown=kairn:kairn /app/.next/standalone ./
COPY --from=build --chown=kairn:kairn /app/.next/static ./.next/static
COPY --from=build --chown=kairn:kairn /app/public ./public
# Outils pour migrations, seed et worker
COPY --from=build --chown=kairn:kairn /app/node_modules ./node_modules
COPY --from=build --chown=kairn:kairn /app/prisma ./prisma
COPY --from=build --chown=kairn:kairn /app/prisma.config.ts /app/package.json /app/tsconfig.json ./
COPY --from=build --chown=kairn:kairn /app/src ./src
COPY --from=build --chown=kairn:kairn /app/scripts ./scripts
COPY --from=build --chown=kairn:kairn /app/content ./content
RUN mkdir -p /app/storage && chown kairn:kairn /app/storage
USER kairn
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s CMD curl -fsS http://localhost:3000/health || exit 1
CMD ["node", "server.js"]
