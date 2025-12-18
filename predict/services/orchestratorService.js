// Importa los módulos necesarios
const { fetchKunna } = require('../../api/kunnaService'); 
const { savePredictionResult } = require('./predictionService'); 

// Alias fijo para metadatos (Electric Meter: MLU00360002)
const ALIAS = "6339651"; 

const axios = require("axios");

/**
 * Función central que coordina el flujo de adquisición, predicción y persistencia.
 * @param {Date} targetDate - Fecha y hora objetivo para la que se hará la predicción.
 */
async function runPredictionFlow(targetDate) {
    
    console.log("--- Ejecutando Orquestador de Predicción ---");

    // --- CÁLCULO DEL RANGO DE KUNNA ---
    // Time_end = target date - 1 hora
    const timeEnd = new Date(targetDate.getTime() - 1 * 60 * 60 * 1000); 
    
    // Time_start = time_end - 3 horas (para obtener 3 puntos de datos de consumo)
    const timeStart = new Date(timeEnd.getTime() - 3 * 60 * 60 * 1000); 

    console.log(`Rango Kunna: ${timeStart.toISOString()} a ${timeEnd.toISOString()}`);

    try {
        // 1. ADQUISICIÓN: Obtener datos de Kunna
        const rawKunnaData = await fetchKunna(timeStart, timeEnd);

        if (!rawKunnaData || rawKunnaData.values.length === 0) {
            console.log("⚠️ Flujo detenido: Kunna no devolvió datos útiles para procesar.");
            return;
        }

        // 1.5. PROCESAMIENTO: Extraer features
        const { features, featureCount, dailyValues, daysUsed } = extractFeatures(rawKunnaData);

        if (features.length !== 7) { 
            // Esto es un error, pero el flujo continúa para ver la respuesta del predictor
            console.error(`❌ ERROR DE FEATURES: El modelo espera 7, se extrajeron ${features.length}.`);
        }
        
        // 2. PREDICCIÓN (Llamada REST al microservicio PREDICT)
        // Usamos la variable de entorno PREDICT_SERVICE_URL (configurada en .env.docker)
        const PREDICT_SERVICE_URL = process.env.PREDICT_SERVICE_URL || 'http://predict:3002/api/v1/prediction'; 
        
        const predictBody = {
            features: features,
            meta: {
                featureCount: featureCount,
                // Puedes añadir aquí la versión del scaler o el modelo si es necesario
            }
        };

        console.log(`[Orquestador] Llamando al Predictor en ${PREDICT_SERVICE_URL}`);
        
        // Usamos la función auxiliar callPredictService para mejor manejo de errores
        const predictResponse = await callPredictService(predictBody); 
        
        // Asumiendo que predictResponse tiene la forma { prediction: value }
        const prediction = predictResponse.prediction; 
        const scalerVersion = "v1.0"; // Versión del scaler (hardcodeada por ahora)

        console.log(`✅ Predicción recibida: ${prediction}`);
        
        // 3. Preparar el objeto de Persistencia
        const predictionObjectToSave = {
            targetDate: targetDate, 
            predictionValue: prediction, // Añadimos el valor de la predicción
            features: features, 
            featureCount: featureCount, 
            scalerVersion: scalerVersion, 
            dailyValues: dailyValues, 
            kunnaMeta: {
                alias: ALIAS,
                name: "1d", // Nombre del medidor (ej: 1 día de predicción)
                daysUsed: daysUsed 
            },
            fetchMeta: {
                timeStart: timeStart,
                timeEnd: timeEnd,
                source: "Kunna Acquire"
            }
        };

        // 4. PERSISTENCIA: Guardar el resultado en MongoDB
        await savePredictionResult(predictionObjectToSave);
        console.log("✅ Flujo de Orquestador completado exitosamente.");

    } catch (error) {
        console.error("❌ Fallo crítico en el Flujo de Predicción:", error.message);
    }
}


/**
 * Función que procesa los datos crudos de Kunna para extraer las 7 features.
 * @param {Object} rawKunnaData - Objeto de respuesta de Kunna con 'values' y 'columns'.
 * @returns {Object} Contiene: features (array de 7), featureCount, dailyValues, daysUsed.
 */
function extractFeatures(rawKunnaData) {
    // 1. Convertir los valores de consumo a números (float)
    const consumptionValues = rawKunnaData.values.map(v => parseFloat(v));

    if (consumptionValues.length < 3) {
        console.warn("No hay suficientes valores de consumo (se necesitan 3) para extraer features.");
        return { features: [], featureCount: 0, dailyValues: [], daysUsed: [] };
    }

    // --- LÓGICA DE EXTRACCIÓN REAL ---
    // El modelo espera 7 features: [3 Consumo, 4 Temporales]
    
    // 1. Features de Consumo: Los últimos 3 valores obtenidos
    const consumptionFeatures = consumptionValues.slice(-3); // Toma los últimos 3 valores

    // 2. Features Temporales (deben coincidir con el pre-procesamiento de Kaggle)
    // Usamos la última marca de tiempo de los datos de Kunna
    const lastTimestamp = new Date(rawKunnaData.columns.slice(-1)[0]);
    
    const hour = lastTimestamp.getHours(); 
    const dayOfWeek = lastTimestamp.getDay(); // 0=Domingo, 1=Lunes, ...
    const month = lastTimestamp.getMonth() + 1; // 1=Enero, ...
    const dayOfMonth = lastTimestamp.getDate(); // Día del mes para la 4ª temporal
    
    // 3. Concatenar todas las features (3 Consumo + 4 Temporales = 7)
    const finalFeatures = [
        ...consumptionFeatures,
        hour,
        dayOfWeek,
        month,
        dayOfMonth
    ];
    
    // Datos auxiliares para la persistencia
    const dailyValues = consumptionValues;
    const daysUsed = rawKunnaData.columns; // Marcas de tiempo usadas

    return {
        features: finalFeatures,
        featureCount: finalFeatures.length,
        dailyValues: dailyValues,
        daysUsed: daysUsed
    };
}


/**
 * Función auxiliar para llamar al servicio PREDICT y manejar errores.
 * @param {Object} data - Cuerpo de la petición (features y meta).
 * @returns {Object} Respuesta del servicio Predictor.
 */
async function callPredictService(data) {
    // Usamos 'predict' como hostname para la comunicación entre contenedores
    const PREDICT_URL = process.env.PREDICT_SERVICE_URL || 'http://predict:3002/api/v1/prediction';
    console.log(`[ORQ] Llamando al predictor en: ${PREDICT_URL}`);

    try {
        const response = await axios.post(PREDICT_URL, data);
        return response.data; // Devuelve el objeto de predicción { prediction: value }
    } catch (error) {
        // Un error en la API REST de predict es CRÍTICO para aquire
        console.error('❌ ERROR al llamar al servicio PREDICT:', error.message);
        // Lanzamos el error para que el 'try-catch' superior lo atrape.
        throw new Error(`Fallo de Predictor: ${error.message}`);
    }
}


module.exports = {
    runPredictionFlow
};