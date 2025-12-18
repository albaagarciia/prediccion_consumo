'use strict';

// =======================================================
// === 1. IMPORTACIONES DE MÓDULOS ===
// =======================================================

// Importa el nuevo Orquestador central
const { runPredictionFlow } = require('./predict/services/orchestratorService'); 

// Módulos del API REST
const express = require('express');
const mongoose = require('mongoose');
// Asegúrate de que esta ruta sea correcta: index.js -> controllers
const productoController = require('./controllers/productoController'); 

const app = express();
const PORT = 8080;
        
// =======================================================
// === 2. FUNCIÓN PRINCIPAL (main) ===
// Define la fecha objetivo y llama al Orquestador.
// =======================================================

async function main() {
    
    // --- LÓGICA DE TARGET DATE (HOY O MAÑANA) ---
    const now = new Date();
    const currentHour = now.getHours();

    let targetDate = new Date(now);
    
    // Decidir si predecir hoy o mañana
    if (currentHour >= 23) {
        targetDate.setDate(now.getDate() + 1); 
        console.log("-> Hora actual >= 23:00. Target Date: Mañana.");
    } else {
        console.log("-> Hora actual < 23:00. Target Date: Hoy.");
    }
    
    // Establecer al inicio del día objetivo (00:00:00) para uniformidad
    targetDate.setHours(0, 0, 0, 0); 
    
    console.log(`Target Date para la Predicción: ${targetDate.toISOString()}`);

    // --- LLAMAR AL ORQUESTADOR ---
    console.log("--- Ejecutando Orquestador de Predicción ---");
    try {
        await runPredictionFlow(targetDate);
        console.log("✅ Flujo de predicción completado exitosamente.");
    } catch (error) {
         console.error(`❌ Fallo crítico en el Flujo de Predicción: ${error.message}`);
         // No hacer process.exit(1) para no tumbar el API REST, pero registrar el fallo.
    }
}


// =======================================================
// === 3. CONFIGURACIÓN DEL API REST (EXPRESS/MONGO) ===
// =======================================================

app.use(express.json());

// Definir las rutas del API
app.get('/api/producto/:id', productoController.obtenerProductoPorId);
app.post('/api/producto', productoController.crearProducto);
app.put('/api/producto/:id', productoController.actualizarProducto);

// Iniciar el servidor
app.listen(PORT, () => {
    console.log(`API REST ejecutándose en http://localhost:${PORT}`);
});


// =======================================================
// === 4. CONEXIÓN A MONGO DB E INICIO DE LA LÓGICA ===
// =======================================================

// Corregido: Usamos 'sodDB' o el nombre que corresponda a la BD de la práctica.
// Aumentado: serverSelectionTimeoutMS a 30 segundos.
mongoose.connect('mongodb://mongo:27017/sodDB', { 
    serverSelectionTimeoutMS: 30000 
})
.then(() => {
    console.log('Conexión a la base de datos establecida');
    
    // 💡 AJUSTE CRÍTICO: Añadimos un retraso de 5s.
    // Esto da tiempo al contenedor 'predict' para que levante su servidor, 
    // previniendo el ECONNREFUSED intermitente.
    console.log("Esperando 5 segundos antes de iniciar el flujo de predicción...");
    setTimeout(() => {
        // INICIO DEL FLUJO: Llamamos a main() solo cuando la conexión es segura y tras el retraso.
        main(); 
    }, 5000); 

}).catch(err => {
    console.error('Error de conexión a la base de datos:', err);
    process.exit(1);
});

