FROM node:20-slim

RUN apt-get update && apt-get install -y \
  python3 \
  make \
  g++ \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .

RUN mkdir -p /data/database /data/uploads /data/backups

ENV NODE_ENV=production \
  DB_FILE=/data/database/erp.sqlite \
  UPLOAD_DIR=/data/uploads \
  BACKUP_DIR=/data/backups

EXPOSE 3000

CMD ["node", "server.js"]
