# ==============================================================================
# Production Multi-Stage Dockerfile for Render Web Service
# ==============================================================================

# ------------------------------------------------------------------------------
# Stage 1: Build Frontend Assets
# ------------------------------------------------------------------------------
FROM node:20-alpine AS frontend-builder
WORKDIR /app/frontend

COPY frontend/package*.json ./
RUN npm ci || npm install

COPY frontend/ ./
# Build frontend with production relative API routing (/api/v1) by default
ARG VITE_API_URL=/api/v1
ENV VITE_API_URL=$VITE_API_URL
RUN npm run build

# ------------------------------------------------------------------------------
# Stage 2: Install Backend Production Dependencies
# ------------------------------------------------------------------------------
FROM node:20-alpine AS backend-deps
WORKDIR /app/backend

COPY backend/package*.json ./
RUN npm ci --only=production || npm install --production

# ------------------------------------------------------------------------------
# Stage 3: Runner (Slim Production Container)
# ------------------------------------------------------------------------------
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=10000

# Copy backend dependencies and code
COPY --from=backend-deps /app/backend/node_modules ./backend/node_modules
COPY backend/ ./backend/

# Copy compiled frontend assets for Express to serve
COPY --from=frontend-builder /app/frontend/dist ./frontend/dist

# Render listens on port 10000 by default
EXPOSE 10000

WORKDIR /app/backend
CMD ["node", "server.js"]
