# Reservation of Flights: Next.js standalone server (Dokploy).
# Runtime env (set in Dokploy as runtime variables; server-only, never inlined into JS):
#   SKYFARES_API_URL, SKYFARES_WEBSITE_ID, NEWSLETTER_WEBHOOK_URL, CONTACT_WEBHOOK_URL, FARE_SAMPLING
# Build argument: ALLOW_INDEXING (default true = production; pass false for a staging build).
# It is also set in the runtime image, because pages that revalidate at runtime re-read it.

FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-alpine AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
# Baked into static pages and robots.txt at build time (a Dokploy BUILD argument).
# Defaults to true (the site is live); a staging build must pass ALLOW_INDEXING=false.
ARG ALLOW_INDEXING=true
ENV ALLOW_INDEXING=$ALLOW_INDEXING
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app
# Pages that revalidate at runtime (the home page every 15 min) re-read ALLOW_INDEXING,
# so the running server needs the same value as the build or they turn noindex.
ARG ALLOW_INDEXING=true
ENV ALLOW_INDEXING=$ALLOW_INDEXING
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
RUN addgroup -S nodejs -g 1001 && adduser -S nextjs -u 1001 -G nodejs
COPY --from=builder --chown=nextjs:nodejs /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
RUN mkdir -p /app/.data && chown nextjs:nodejs /app/.data
VOLUME ["/app/.data"]
USER nextjs
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s CMD wget -qO- http://127.0.0.1:3000/ >/dev/null || exit 1
CMD ["node", "server.js"]
