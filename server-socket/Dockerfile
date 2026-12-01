ARG NODE_IMAGE=node:20-alpine
FROM ${NODE_IMAGE}

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .

RUN mkdir -p /logs && chown -R node:node /app /logs

USER node

EXPOSE 3002

CMD ["node", "server.js"]
