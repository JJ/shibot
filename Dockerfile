FROM node:22-alpine

ENV NODE_ENV=production

WORKDIR /app
RUN chown node:node /app

USER node

COPY --chown=node:node package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY --chown=node:node lib ./lib
COPY --chown=node:node script ./script
COPY --chown=node:node data ./data
COPY --chown=node:node ship-position.json ./

CMD ["sh", "-c", "trap 'trap - INT TERM; kill -TERM $track_pid $bot_pid 2>/dev/null; wait' INT TERM; node script/track-position.js & track_pid=$!; node script/run-bot.js & bot_pid=$!; wait"]
