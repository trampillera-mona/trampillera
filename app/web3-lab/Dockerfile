FROM node:22-alpine
ENV NODE_ENV=production PORT=10000
WORKDIR /app
COPY server.js ./server.js
COPY public ./public
USER node
EXPOSE 10000
CMD ["node","server.js"]
