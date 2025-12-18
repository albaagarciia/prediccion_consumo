# Dockerfile.aquire
FROM node:20-slim
WORKDIR /usr/src/app
COPY package*.json .
RUN npm ci --omit=dev 
COPY . .
# puerto 3001 para el servicio aquire/orquestador
EXPOSE 3001
CMD ["node", "index.js"]