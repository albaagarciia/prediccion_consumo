// Importamos el modelo que creamos en el Paso 1
const PredictionResult = require('../model/predictionResult'); 

/**
 * Guarda el resultado de la predicción en la base de datos.
 * @param {object} predictionData - Objeto con la estructura del PredictionResult.
 * @returns {Promise<object>} El documento guardado.
 */
async function savePredictionResult(predictionData) {
    try {
        const newResult = new PredictionResult(predictionData);
        const savedDoc = await newResult.save();
        console.log(`✅ Resultado de predicción guardado con _id: ${savedDoc._id}`);
        return savedDoc;
    } catch (error) {
        console.error("❌ ERROR al guardar el resultado de predicción:", error);
        throw error;
    }
}

module.exports = {
    savePredictionResult
};