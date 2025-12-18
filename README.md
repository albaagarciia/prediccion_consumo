# P3_SOD - Prediccion de Consumo Electrico

Sistema distribuido de 3 microservicios para predecir el consumo electrico de un edificio de la Universidad de Alicante.

## Ejecucion Rapida

```bash
docker compose build --no-cache && docker compose up -d
```

## Arquitectura

```
┌─────────────────┐
│   POST /api/run │
│   (Client)      │
└────────┬────────┘
         │
         ▼
┌─────────────────┐  GET /api/consumos   ┌─────────────────┐
│  ORCHESTRATOR   │─────────────────────▶│    ACQUIRER     │
│   (port 8080)   │                      │   (port 3001)   │
│                 │                      │  Data from DB   │
│   Coordinates   │                      └────────┬────────┘
│   the flow      │                               │
└────────┬────────┘                               │
         │                                        │
         │ POST /api/v1/prediction                │
         ▼                                        │
┌─────────────────┐                               │
│    PREDICTOR    │                               │
│   (port 3002)   │                               │
│  TensorFlow.js  │                               │
└─────────────────┘                               │
                                                  │
┌─────────────────┐                               │
│     MONGODB     │◀──────────────────────────────┘
│   (port 27017)  │
└─────────────────┘
```

## Servicios

| Servicio         | Puerto | Descripcion                                      |
| ---------------- | ------ | ------------------------------------------------ |
| **orchestrator** | 8080   | API entry point, coordina el flujo de prediccion |
| **acquirer**     | 3001   | Obtiene datos de consumo de MongoDB              |
| **predictor**    | 3002   | Ejecuta modelo TensorFlow.js                     |
| **mongo**        | 27017  | Base de datos MongoDB                            |

## Flujo de Prediccion

1. Cliente hace `POST /api/run` al **orchestrator**
2. **Orchestrator** llama a **acquirer** para obtener datos de consumo
3. **Orchestrator** extrae 7 features:
   - 3 valores de consumo (ultimas 3 horas)
   - 4 valores temporales (hora, dia semana, mes, dia mes)
4. **Orchestrator** envia features al **predictor** via REST
5. **Predictor** ejecuta el modelo MLP y devuelve la prediccion
6. **Orchestrator** guarda el resultado en MongoDB

```
orchestrator:8080/api/run
   │
   ├─→ Calcula fecha objetivo (hoy 00:00:00 o mañana si hora >= 23)
   │
   ├─→ Calcula rango de tiempo: [fechaObjetivo - 4h, fechaObjetivo - 1h]
   │
   ├─→ GET acquirer:3001/api/consumos?start=...&end=...
   │   └─→ Consulta la colección `consumos` en MongoDB
   │   └─→ Devuelve: { columns: [timestamps], values: [0.45, 0.52, 0.61, 0.58] }
   │
   ├─→ Extrae 7 características:
   │   └─→ [0.52, 0.61, 0.58, 23, 2, 12, 17]
   │       ├── 3 valores de consumo (últimas 3 horas)
   │       └── 4 temporales: hora, díaSemana, mes, díaMes
   │
   ├─→ POST predictor:3002/api/v1/prediction
   │   └─→ Inferencia del modelo TensorFlow.js
   │   └─→ Devuelve: { prediction: 3.94... }
   │
   └─→ Guarda en la colección `predictionresults` de MongoDB
       └─→ Devuelve: { success, prediction, savedId }
```

## Requisitos

- Docker y Docker Compose
- Modelo TensorFlow.js en `predictor/model/`

## Instalacion

### 1. Clonar el repositorio

```bash
git clone <repository-url>
cd P3_SOD
```

### 2. Verificar modelo de prediccion

Los archivos del modelo deben estar en:

```
predictor/model/
├── model.json
└── group1-shard1of1.bin
```

### 3. Construir e iniciar los servicios

```bash
docker compose build --no-cache
docker compose up -d
```

### 4. Poblar la base de datos (seed)

La base de datos necesita datos de consumo para funcionar. Con MongoDB ya corriendo, ejecuta la migracion:

```bash
cd seed
npm install
npm run migrate
```

Esto insertara 4 registros de consumo con timestamps relativos a la fecha objetivo.

**Nota:** El script calcula automaticamente las fechas correctas para que coincidan con el rango esperado por el orchestrator.

### 5. Verificar servicios

```bash
docker compose ps
```

Deberias ver:

```
NAME          IMAGE             STATUS    PORTS
acquirer      acquirer:1.0      Up        0.0.0.0:3001->3001/tcp
mongo         mongo:7.0         Up        0.0.0.0:27017->27017/tcp
orchestrator  orchestrator:1.0  Up        0.0.0.0:8080->8080/tcp
predictor     predictor:1.0     Up        0.0.0.0:3002->3002/tcp
```

## Frontend Web

Accede a la interfaz web en: **http://localhost:8080**

La pagina permite ejecutar la prediccion con un boton y muestra:

- El valor de la prediccion
- El ID del resultado guardado

## Endpoints API

### Orchestrator (puerto 8080)

| Metodo | Endpoint      | Descripcion                          |
| ------ | ------------- | ------------------------------------ |
| POST   | `/api/run`    | Ejecuta flujo completo de prediccion |
| GET    | `/api/health` | Health check                         |

#### Ejemplo: Ejecutar Prediccion

```bash
curl -X POST http://localhost:8080/api/run
```

Response:

```json
{
  "success": true,
  "prediction": 3.94,
  "savedId": "69443a0921f24c6398335491",
  "cached": false
}
```

Si ya existe una prediccion para la misma fecha objetivo, devuelve `cached: true` en lugar de crear un duplicado.

Con fecha especifica:

```bash
curl -X POST http://localhost:8080/api/run \
  -H "Content-Type: application/json" \
  -d '{"targetDate": "2025-12-18T00:00:00.000Z"}'
```

### Acquirer (puerto 3001)

| Metodo | Endpoint                      | Descripcion              |
| ------ | ----------------------------- | ------------------------ |
| GET    | `/api/consumos?start=X&end=Y` | Obtener datos de consumo |
| GET    | `/api/health`                 | Health check             |

#### Ejemplo: Obtener Consumos

```bash
curl "http://localhost:3001/api/consumos?start=2025-12-17T20:00:00.000Z&end=2025-12-17T23:00:00.000Z"
```

Response:

```json
{
  "columns": ["2025-12-17T20:00:00.000Z", "2025-12-17T21:00:00.000Z", ...],
  "values": [0.45, 0.52, 0.61, 0.58]
}
```

### Predictor (puerto 3002)

| Metodo | Endpoint             | Descripcion                      |
| ------ | -------------------- | -------------------------------- |
| POST   | `/api/v1/prediction` | Ejecutar prediccion con features |
| GET    | `/api/v1/health`     | Health check                     |
| GET    | `/api/v1/ready`      | Estado del modelo                |

#### Ejemplo: Prediccion Directa

```bash
curl -X POST http://localhost:3002/api/v1/prediction \
  -H "Content-Type: application/json" \
  -d '{"features": [0.45, 0.52, 0.61, 23, 3, 12, 17]}'
```

Response:

```json
{
  "status": "success",
  "prediction": 3.94,
  "model_info": {
    "ready": true,
    "modelVersion": "v1.0",
    "inputDim": 7
  }
}
```

## Base de Datos (MongoDB)

### Colecciones

| Coleccion           | Servicio     | Descripcion                |
| ------------------- | ------------ | -------------------------- |
| `consumos`          | acquirer     | Datos de consumo historico |
| `predictionresults` | orchestrator | Resultados de predicciones |

### Consultar datos

```bash
docker exec -it mongo mongosh sodDB

# Ver predicciones
db.predictionresults.find().sort({createdAt: -1}).limit(5)

# Ver consumos
db.consumos.find().limit(5)
```

## Logs

```bash
# Ver todos los logs
docker compose logs

# Logs por servicio
docker compose logs orchestrator
docker compose logs acquirer
docker compose logs predictor

# Seguir logs en tiempo real
docker compose logs -f
```

## Estructura del Proyecto

```
P3_SOD/
├── docker-compose.yml
├── README.md
│
├── orchestrator/           # Servicio orquestador
│   ├── Dockerfile
│   ├── package.json
│   ├── server.js
│   ├── public/
│   │   └── index.html      # Frontend web
│   ├── routes/
│   │   └── orchestratorRoutes.js
│   ├── services/
│   │   └── orchestratorService.js
│   └── models/
│       └── PredictionResult.js
│
├── acquirer/               # Servicio de adquisicion
│   ├── Dockerfile
│   ├── package.json
│   ├── server.js
│   ├── routes/
│   │   └── acquireRoutes.js
│   ├── services/
│   │   └── kunnaService.js
│   └── models/
│       └── Consumo.js
│
├── predictor/              # Servicio de prediccion
│   ├── Dockerfile
│   ├── package.json
│   ├── server.js
│   ├── routes/
│   │   └── predictRoutes.js
│   ├── services/
│   │   └── tfModelService.js
│   └── model/              # Modelo TensorFlow.js
│       ├── model.json
│       └── group1-shard1of1.bin
│
├── seed/                   # Migracion de datos
│   ├── package.json
│   ├── migrate.js
│   └── consumos.json
│
└── Datos/                  # Datos de entrenamiento
    ├── X_consumo.csv
    └── y_consumo.csv
```

## Comandos Utiles

```bash
# Iniciar servicios
docker compose up -d

# Detener servicios
docker compose down

# Reconstruir un servicio
docker compose build --no-cache orchestrator
docker compose up -d orchestrator

# Reset completo (borra BD)
docker compose down -v
docker compose up -d
```

## Tecnologias

- **Node.js 20** - Runtime
- **Express 5** - Framework REST API
- **MongoDB 7** - Base de datos
- **Mongoose 9** - ODM
- **TensorFlow.js** - Inferencia ML
- **Docker** - Contenedorizacion
- **Axios** - Cliente HTTP

## Autores

- Universidad de Alicante - SOD Practica 3
