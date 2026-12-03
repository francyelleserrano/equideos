# ==========================================
# Estágio 1: Build (compilação do TypeScript)
# ==========================================
FROM node:20-alpine AS builder

WORKDIR /usr/src/app

# Ferramentas para compilar o better-sqlite3 (módulo nativo) caso não haja
# binário pronto para o Alpine. Ficam só neste estágio, fora da imagem final.
RUN apk add --no-cache python3 make g++

# Copia primeiro só os arquivos de dependências, para aproveitar o cache do Docker
COPY package*.json ./
RUN npm ci

# Copia o código e compila para dist/
COPY tsconfig*.json nest-cli.json ./
COPY src ./src
RUN npm run build

# Mantém só as dependências de produção e limpa o cache do npm
RUN npm prune --omit=dev && npm cache clean --force


# ==========================================
# Estágio 2: Runner (execução em produção)
# ==========================================
FROM node:20-alpine AS runner

ENV NODE_ENV=production \
    PORT=3000 \
    DB_PATH=/database/database.sqlite

WORKDIR /usr/src/app

# node_modules vem do builder (mesma base Alpine), então o binário do
# better-sqlite3 é compatível com este container
COPY --from=builder --chown=node:node /usr/src/app/package*.json ./
COPY --from=builder --chown=node:node /usr/src/app/node_modules ./node_modules
COPY --from=builder --chown=node:node /usr/src/app/dist ./dist

# Pastas persistidas em volume: banco SQLite e fotos enviadas
RUN mkdir -p /database /usr/src/app/uploads \
    && chown -R node:node /database /usr/src/app/uploads
VOLUME ["/database", "/usr/src/app/uploads"]

# Roda sem root
USER node

EXPOSE 3000

CMD ["node", "dist/main.js"]
