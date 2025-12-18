const express = require('express');
// ... otras importaciones

// Importar la función de conexión
const connectDB = require('./db.config.js'); 

const app = express();
const PORT = process.env.AQUIRE_PORT || 3000;

// Llamar a la conexión ANTES de iniciar el servidor HTTP
connectDB().then(() => {
    // Definir rutas y middleware aquí...
    // app.use(...)
    // app.post(...)

    // Iniciar el servidor SOLO después de que la DB esté conectada
    app.listen(PORT, () => {
        console.log(`Microservicio Aquire corriendo en el puerto ${PORT}`);
    });
}).catch(error => {
    console.error("Error fatal: No se pudo iniciar el servicio debido a fallos de DB.");
    // No es necesario process.exit(1) aquí, ya lo hace connectDB,
    // pero es buena práctica manejar la promesa fallida.
});