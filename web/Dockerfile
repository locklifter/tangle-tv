FROM node:22-alpine
ENV NODE_ENV=production PORT=4646 TRUST_PROXY=1
WORKDIR /game
COPY game/ ./
USER node
EXPOSE 4646
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1:4646/health || exit 1
CMD ["node", "server.js"]
