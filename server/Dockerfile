FROM node:22-slim
WORKDIR /app
COPY package.json ./
COPY *.js ./
ENV PORT=8787
EXPOSE 8787
CMD ["node", "--experimental-sqlite", "index.js"]
