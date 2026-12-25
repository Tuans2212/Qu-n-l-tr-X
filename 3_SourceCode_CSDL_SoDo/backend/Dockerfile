FROM node:24-alpine
WORKDIR /app

COPY backend/package.json ./backend/package.json
COPY backend/package-lock.json ./backend/package-lock.json
RUN cd backend && npm ci --omit=dev

COPY backend ./backend
COPY frontend-shared ./frontend-shared
COPY frontend-customer ./frontend-customer
COPY frontend-admin ./frontend-admin

WORKDIR /app/backend
EXPOSE 8080 8081
CMD ["node", "src/server.js"]
