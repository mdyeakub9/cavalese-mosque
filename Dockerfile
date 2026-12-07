# syntax=docker/dockerfile:1
# Builds two images from the monorepo:
#   --target api  -> Node API (runs DB migrations on start)
#   --target web  -> Caddy serving the web app + landing page and proxying /api

FROM node:22-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY apps/landing/package.json apps/landing/
RUN npm ci

FROM deps AS build
COPY . .
RUN npm run build -w apps/api \
 && npm run build -w apps/web \
 && npm run build -w apps/landing

# ---------- API ----------
FROM node:22-bookworm-slim AS api
WORKDIR /app
ENV NODE_ENV=production
COPY --from=deps /app/node_modules ./node_modules
COPY --from=build /app/apps/api/package.json ./apps/api/
COPY --from=build /app/apps/api/dist ./apps/api/dist
COPY --from=build /app/apps/api/prisma ./apps/api/prisma
COPY --from=build /app/apps/api/prisma.config.ts ./apps/api/
WORKDIR /app/apps/api
USER node
EXPOSE 3000
# On every start: apply DB migrations, make sure default categories + first admin exist, then run.
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/seed.js && node dist/index.js"]

# ---------- Web (Caddy) ----------
FROM caddy:2-alpine AS web
COPY deploy/Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/apps/web/dist /srv/app
COPY --from=build /app/apps/landing/dist /srv/landing
