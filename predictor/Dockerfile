# Imagen base con Node 20
FROM node:20-slim

# Instalar dependencias de compilación para TensorFlow.js
RUN apt-get update && apt-get install -y \
    python3 \
    make \
    g++ \
    && rm -rf /var/lib/apt/lists/*

# Directorio de trabajo dentro del contenedor
WORKDIR /usr/src/app

# Copiamos primero manifiestos para cachear dependencias
COPY package*.json ./

# Instalamos dependencias de producción y compilamos TensorFlow nativo
RUN npm ci --omit=dev && npm rebuild @tensorflow/tfjs-node --build-from-source

# Copiamos el resto del código (incluye /model)
COPY . .

# El servicio escucha en 3002
EXPOSE 3002

# Comando de arranque
CMD ["node", "server.js"]