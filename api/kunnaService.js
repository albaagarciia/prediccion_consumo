// api/kunnaService.js
'use strict';

// Importa el Modelo de Mongoose (que debe estar en ../models/Consumo.js)
const Consumo = require('../models/Consumo'); 

/**
 * Llama a MongoDB con un rango [timeStart, timeEnd] para simular la adquisición
 * de datos históricos de consumo de Kunna.
 * * @param {Date} timeStart - Inicio del rango de tiempo.
 * @param {Date} timeEnd - Fin del rango de tiempo.
 * @returns {Object} { columns: [timestamps], values: [consumo_t_values] }
 */
async function fetchKunna(timeStart, timeEnd) {
    
    // 1. Consultar la base de datos local usando el rango de tiempo
    const data = await Consumo.find({
        timestamp: {
            $gte: timeStart,
            $lte: timeEnd
        }
    })
    .sort({ timestamp: 1 }) // Asegurar el orden cronológico
    // Solo seleccionamos los campos necesarios para la función extractFeatures en el Orquestador
    .select('timestamp consumo_t') 
    .lean() 
    .exec();

    if (data.length === 0) {
        console.warn(`[KunnaService] No se encontraron datos de consumo entre ${timeStart.toISOString()} y ${timeEnd.toISOString()}`);
        return { values: [], columns: [] }; // Retorna la estructura vacía que el Orquestador espera
    }

    // 2. Formatear la salida para que coincida con la estructura de la API Kunna original:
    // columns = timestamps (usados para features temporales)
    // values = valores de consumo_t (usados para features de consumo t, t-1, t-2)
    
    const columns = data.map(doc => doc.timestamp.toISOString());
    const consumptionValues = data.map(doc => doc.consumo_t);
    
    return {
        columns: columns,
        values: consumptionValues
    };
}

module.exports = {
    fetchKunna
};