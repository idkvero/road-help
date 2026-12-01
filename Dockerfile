ARG NODE_IMAGE=node:20-slim
FROM ${NODE_IMAGE}

RUN apt-get update \
  && apt-get install -y --no-install-recommends postgresql-client \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production && npm install --no-save sequelize-cli

COPY . .

RUN mkdir -p /logs && chown -R node:node /app /logs

USER node

EXPOSE 3000

CMD ["sh", "docker-entrypoint.sh"]
