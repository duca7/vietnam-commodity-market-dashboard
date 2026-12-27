FROM node:24-bookworm-slim AS base
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates openssl && rm -rf /var/lib/apt/lists/*
RUN npm install --global pnpm@12.18.0
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY packages/db/package.json packages/db/
COPY packages/contracts/package.json packages/contracts/
RUN pnpm install --frozen-lockfile
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN pnpm db:generate && pnpm --filter @pulse/api build

FROM base AS api
ENV NODE_ENV=production API_HOST=0.0.0.0
USER node
CMD ["node","apps/api/dist/main.js"]

FROM base AS web-build
ENV API_INTERNAL_URL=http://api:4000
RUN pnpm --filter @pulse/web build

FROM web-build AS web
ENV NODE_ENV=production
USER node
CMD ["pnpm","--filter","@pulse/web","exec","next","start","--hostname","0.0.0.0"]
