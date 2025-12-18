// predictionService.js

// Importamos el modelo que creamos en el Paso 1
const PredictionResult = require('../model/predictionResult'); 

/**
 * Guarda el resultado de la predicción en la base de datos.
 * Aplica limpieza y des-serialización a los arrays que llegan como strings.
 * * @param {object} predictionData - Objeto con la estructura del PredictionResult.
 * @returns {Promise<object>} El documento guardado.
 */
async function savePredictionResult(predictionData) {
    
    let cleanedFeatures;
    let cleanedDailyValues;

    // 1. Des-serialización y Limpieza de Features y DailyValues
    try {
        // Función auxiliar para limpiar la cadena: 
        // 1. Quitar espacios y saltos de línea (replace(/\s/g, ''))
        // 2. Reemplazar NaN por 'null' (que Mongoose sí puede guardar)
        // 3. Convertir la cadena JSON limpia en un objeto/array JavaScript (JSON.parse)
        const cleanAndParse = (value) => {
            if (typeof value === 'string') {
                // Si es un String (el problema de serialización)
                const cleanString = value.replace(/\s/g, '').replace(/NaN/g, 'null');
                return JSON.parse(cleanString);
            }
            // Si ya es un Array (el estado correcto), devolverlo sin cambios
            return value;
        };

        // Aplicar la limpieza a los campos problemáticos
        cleanedFeatures = cleanAndParse(predictionData.features);
        cleanedDailyValues = cleanAndParse(predictionData.dailyValues);

    } catch (e) {
        // Si la limpieza falla (ej: el JSON está corrupto)
        console.error("❌ ERROR al limpiar/parsear los arrays de predicción:", e.message);
        throw new Error(`Fallo al preparar los datos de Mongoose: ${e.message}`);
    }
    
    // 2. Construir el objeto final con los arrays limpios
    const finalData = {
        ...predictionData, // Copiamos el resto de campos (targetDate, predictionValue, metadata, etc.)
        features: cleanedFeatures,
        dailyValues: cleanedDailyValues
    };

    // 3. Guardar el resultado en la base de datos
    try {
        const newResult = new PredictionResult(finalData);
        const savedDoc = await newResult.save();
        console.log(`✅ Resultado de predicción guardado con _id: ${savedDoc._id}`);
        return savedDoc;
    } catch (error) {
        console.error("❌ ERROR de Validación Mongoose al guardar:", error);
        throw error;
    }
}

module.exports = {
    savePredictionResult
};