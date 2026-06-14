# ============================================
# Stage 1: Dependencies
# ============================================
FROM node:22-alpine AS deps
WORKDIR /app

# Strong npm network stability (important for your errors)
RUN npm config set fetch-retries 10 \
 && npm config set fetch-retry-mintimeout 20000 \
 && npm config set fetch-retry-maxtimeout 120000 \
 && npm config set fetch-timeout 900000

COPY package*.json ./

RUN npm ci --no-audit --no-fund


# ============================================
# Stage 2: Builder
# ============================================
FROM node:22-alpine AS builder
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

# =====================================================
# IMPORTANT: Prisma network stability fix
# =====================================================
ENV PRISMA_ENGINES_MIRROR=https://binaries.prisma.sh
ENV PRISMA_CLI_BINARY_TARGETS=linux-musl-openssl-3.0.x

# Generate Prisma client (retry-safe)
RUN npx prisma generate

# Build TypeScript
RUN npm run build


# ============================================
# Stage 3: Production Dependencies
# ============================================
FROM node:22-alpine AS prod-deps
WORKDIR /app

COPY package*.json ./

RUN npm config set fetch-retries 10 \
 && npm config set fetch-retry-mintimeout 20000 \
 && npm config set fetch-retry-maxtimeout 120000 \
 && npm config set fetch-timeout 900000

RUN npm ci --omit=dev --no-audit --no-fund


# ============================================
# Stage 4: Production Runtime
# ============================================
FROM node:22-alpine AS production
WORKDIR /app

ENV NODE_ENV=production

RUN apk add --no-cache wget

# Create non-root user
RUN addgroup -S nodejs -g 1001 \
 && adduser -S nodejs -u 1001

# Copy build output
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/package.json ./package.json

# IMPORTANT: ensure prisma client exists (no network calls here)
RUN npx prisma generate

RUN chown -R nodejs:nodejs /app
USER nodejs

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=10s --start-period=10s --retries=3 \
  CMD wget -qO- http://localhost:3000/health || exit 1

CMD ["node", "dist/app.js"]