// predict/routes/predictRoutes.js
const express = require("express");
const router = express.Router();
const tfModelService = require('../services/tfModelService') //

// ----------------------------------------------------
// 1. ENDPOINT CORREGIDO: POST /prediction
// Coincide con la llamada de 'aquire'
// ----------------------------------------------------
router.post('/prediction', async (req, res) => {
    try {
        const features = req.body.features; 
        const modelInfo = tfModelService.getModelInfo(); //
        const inputDim = modelInfo.inputDim; //

        // VALIDACIÓN CRÍTICA: Asegura que el array tenga la dimensión correcta
        if (!Array.isArray(features) || features.length !== inputDim) {
            return res.status(400).json({ 
                error: `Se requiere un array 'features' con ${inputDim} elementos.`,
                received: features ? features.length : "none"
            });
        }

        // Ejecutar la predicción
        const prediction = await tfModelService.predict(features); //

        // Respuesta exitosa
        res.status(200).json({
            status: "success",
            prediction: prediction,
            model_info: modelInfo
        });

    } catch (error) {
        console.error("[PREDICT] Error al procesar la predicción:", error.message);
        res.status(500).json({ error: "Internal Server Error durante la predicción", details: error.message });
    }
});

// 2. Rutas de Health y Ready (simplificadas o ajustadas)
// Usamos el servicio directamente para el estado 'ready'
router.get("/health", (req, res) => res.status(200).json({ status: "OK" }));

router.get("/ready", (req, res) => res.status(200).json(tfModelService.getModelInfo()));

// 3. Exportar el router
module.exports = router;