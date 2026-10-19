# syntax=docker/dockerfile:1.7
# Build da API a partir da RAIZ do monorepo:
#   docker build -f apps/api/Dockerfile -t qinstante-api .

FROM node:22.13-slim AS base
ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
# corepack do Node 22.13 tem chaves de assinatura antigas do npm → instalar pnpm direto
RUN npm install -g pnpm@10.15.1
WORKDIR /repo

FROM base AS build
# 1) só manifests → cache de dependências não invalida a cada mudança de código
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc* ./
COPY apps/api/package.json apps/api/package.json
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm install --frozen-lockfile --filter @qinstante/api...
# 2) código
COPY apps/api apps/api
RUN pnpm --filter @qinstante/api generate && pnpm --filter @qinstante/api build

FROM base AS production
ENV NODE_ENV=production
COPY --from=build /repo/package.json /repo/pnpm-workspace.yaml ./
COPY --from=build /repo/node_modules ./node_modules
COPY --from=build /repo/apps/api/package.json ./apps/api/package.json
COPY --from=build /repo/apps/api/node_modules ./apps/api/node_modules
COPY --from=build /repo/apps/api/dist ./apps/api/dist
COPY --from=build /repo/apps/api/prisma ./apps/api/prisma
COPY --from=build /repo/apps/api/newrelic.js ./apps/api/newrelic.js
WORKDIR /repo/apps/api
EXPOSE 80
# migrations antes de subir (mesmo comportamento do Dockerfile antigo)
CMD ["sh", "-c", "./node_modules/.bin/prisma migrate deploy && node -r newrelic dist/src/main.js"]
