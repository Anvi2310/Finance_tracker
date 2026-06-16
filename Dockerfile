# ──── Stage 1: Build frontend ──────────────────────────────────
FROM node:20-alpine AS frontend-build
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# ──── Stage 2: Production server ───────────────────────────────
FROM node:20-alpine AS production
WORKDIR /app

# Install backend dependencies
COPY backend/package*.json ./
RUN npm ci --omit=dev

# Copy backend source
COPY backend/src ./src
COPY backend/data ./data
COPY backend/.env ./.env

# Copy frontend build into backend static
COPY --from=frontend-build /app/frontend/dist ./public

# Serve frontend from Express in production
ENV NODE_ENV=production
ENV PORT=4000

# Add health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s \
  CMD wget --quiet --tries=1 --spider http://localhost:4000/api/health || exit 1

# Non-root user for security
RUN addgroup -g 1001 -S fintrack && adduser -S fintrack -u 1001
RUN chown -R fintrack:fintrack /app
USER fintrack

EXPOSE 4000
CMD ["node", "src/index.js"]
