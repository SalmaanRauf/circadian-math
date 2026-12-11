FROM node:22-alpine

WORKDIR /app

COPY package.json ./
COPY dist ./dist
COPY bin ./bin
COPY glama.json ./

USER node

ENTRYPOINT ["node", "bin/mcp-server.mjs"]
