# Neuly — API server + frontend in one container.
# Run the scheduler as a second container from the same image:
#   docker run ... neuly npm run schedule
FROM node:22-slim

WORKDIR /app

# Install dependencies first for layer caching
COPY crawlers/package.json crawlers/package-lock.json ./crawlers/
RUN cd crawlers && npm ci

# App code: server + crawlers, and the frontend source (compiled at start)
COPY crawlers ./crawlers
COPY web ./web

WORKDIR /app/crawlers

ENV NODE_ENV=production
EXPOSE 3001

# Applies the (idempotent) schema, seeds only if the database is empty,
# then starts the API server, which compiles the frontend (web/src → one
# minified bundle, under a second) and serves it.
CMD ["npm", "run", "deploy:start"]
