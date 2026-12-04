# ===== Estágio 1: Build =====
FROM node:20-alpine AS builder
WORKDIR /app
ENV CI=1 EXPO_NO_TELEMETRY=1

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build:web        # gera /app/dist

# ===== Estágio 2: Execução =====
FROM nginxinc/nginx-unprivileged:1.27-alpine AS runner

# URL interna do backend na rede Docker (a DTI pode sobrescrever via .env)
ENV BACKEND_URL=http://backend-do-meu-app:3000

COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=builder /app/dist /usr/share/nginx/html
COPY --chmod=755 env-config.sh /docker-entrypoint.d/40-env-config.sh

USER root
RUN chown -R 101:101 /usr/share/nginx/html
USER 101

EXPOSE 8080