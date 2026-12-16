# =====================================================================
# Imagem da API do Módulo de Eventos (Node 24, multi-stage)
# 1) builder: instala tudo, gera o Prisma Client e compila o TypeScript
# 2) runner:  só o necessário para rodar, com usuário sem privilégios
# =====================================================================
FROM node:24-alpine AS builder
WORKDIR /app

COPY package*.json ./
COPY prisma ./prisma/
COPY prisma.config.ts tsconfig.json ./
RUN npm ci

COPY src ./src
# Sem "npm prune": o runner precisa da CLI do Prisma (devDependency) para
# aplicar as migrations ao subir. A imagem fica um pouco maior, mas simples.
RUN npm run build

FROM node:24-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 appuser

COPY --from=builder --chown=appuser:nodejs /app/package*.json ./
COPY --from=builder --chown=appuser:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=appuser:nodejs /app/dist ./dist
COPY --from=builder --chown=appuser:nodejs /app/prisma ./prisma
COPY --chown=appuser:nodejs prisma.config.ts ./
COPY --chown=appuser:nodejs docs ./docs
COPY --chown=appuser:nodejs uploads/seed ./uploads/seed
RUN mkdir -p storage && chown appuser:nodejs storage uploads

USER appuser
EXPOSE 3002

# Aplica as migrações pendentes e liga a API. A carga inicial (seed) NÃO
# roda aqui: ela apaga os dados e é só para desenvolvimento.
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/server.js"]
