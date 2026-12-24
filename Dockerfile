FROM node:20-bookworm-slim

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY client ./client
COPY server ./server
COPY shared ./shared
COPY scripts ./scripts
COPY database ./database

# Build the Vue bundle without static-demo mode. The API service itself serves
# the bundle and exposes the database-backed /api routes.
RUN npm run build:web

ENV NODE_ENV=production
ENV PORT=3210
EXPOSE 3210

CMD ["npm", "start"]
