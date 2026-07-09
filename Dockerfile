FROM node:22-bookworm-slim

ENV NODE_ENV=production
WORKDIR /app

RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates python3 make g++ \
  && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY public ./public
COPY src ./src
COPY .env.example ./.env.example

RUN mkdir -p /app/data /app/public/device-ui \
  && chown -R node:node /app

USER node

EXPOSE 3000

VOLUME ["/app/data", "/app/public/device-ui"]

CMD ["npm", "start"]
