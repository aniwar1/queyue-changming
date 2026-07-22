# Global ARGs (defaults = public; US/SG without build-arg behave as before; CN has mirrors injected by p2s-operator)
ARG NPM_REGISTRY=https://registry.npmjs.org
ARG APT_MIRROR=deb.debian.org
ARG APT_SECURITY_MIRROR=security.debian.org
ARG APK_MIRROR=dl-cdn.alpinelinux.org

# --- Stage 1: frontend build (Node.js / Debian slim) ---
FROM node:20-slim AS frontend-builder
ARG NPM_REGISTRY
ARG APT_MIRROR
ARG APT_SECURITY_MIRROR
# debian apt mirror: Debian 12 uses the new .sources format, older images use sources.list; all guarded with || to avoid failure
RUN sed -i "s|deb.debian.org|${APT_MIRROR}|g; s|security.debian.org|${APT_SECURITY_MIRROR}|g" /etc/apt/sources.list.d/*.sources 2>/dev/null || \
    sed -i "s|deb.debian.org|${APT_MIRROR}|g; s|security.debian.org|${APT_SECURITY_MIRROR}|g" /etc/apt/sources.list 2>/dev/null || true
RUN npm config set registry ${NPM_REGISTRY}
WORKDIR /app/frontend
# Leverage the Docker cache layer
COPY frontend/package*.json ./
RUN npm install
COPY frontend/ .
RUN npm run build

# --- Stage 2: backend build (Node.js / Alpine) ---
FROM node:20-alpine AS backend-builder
ARG NPM_REGISTRY
ARG APK_MIRROR
RUN sed -i "s|dl-cdn.alpinelinux.org|${APK_MIRROR}|g" /etc/apk/repositories
RUN npm config set registry ${NPM_REGISTRY}
RUN apk add --no-cache libc6-compat python3 make g++
WORKDIR /app/backend
COPY backend/package*.json ./
RUN npm install
COPY backend/ .
# mkdir fallback: even when the source project did not create backend/data, ensure the directory exists in the builder,
# to avoid the Stage 3 COPY --from=... /app/backend/data failing.
RUN npm run build && npm prune --production && mkdir -p data

# --- Stage 3: production runtime (Alpine) ---
FROM node:20-alpine
ARG APK_MIRROR
RUN sed -i "s|dl-cdn.alpinelinux.org|${APK_MIRROR}|g" /etc/apk/repositories
RUN apk add --no-cache libc6-compat
WORKDIR /app
COPY --from=backend-builder /app/backend/dist ./backend/dist
COPY --from=backend-builder /app/backend/node_modules ./backend/node_modules
COPY --from=backend-builder /app/backend/package.json ./backend/
# After the 38a5db9 refactor introduced the three stages, backend/data was missed in COPY, causing data loss when
# publishing apps that read local data files (the 110900 livestream-dashboard incident). This line restores the pre-March behavior.
COPY --from=backend-builder /app/backend/data ./backend/data
COPY --from=frontend-builder /app/frontend/dist ./static
COPY migrations ./migrations
RUN mkdir -p /app/data

ENV NODE_ENV=production
EXPOSE 8000
CMD ["node", "backend/dist/index.js"]
