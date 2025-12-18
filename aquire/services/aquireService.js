// ... (imports)

async function adquirirYGuardarDatos(query) {
    // ... (Llamada a axios)

    // 2. Lógica de Guardado en DB (DESCOMENTAR y USAR)
    // Asumiendo que 'data' es un array de objetos
    try {


        // Insertar múltiples documentos (si data es un array)
        await Consumo.insertMany(data); 

        console.log(`Datos adquiridos y guardados. Total: ${data.length}`);
        return { success: true, count: data.length }; // Mejor devolver el count que los datos

    } catch (dbError) {
        console.error('Error al guardar en la DB:', dbError.message);
        return { success: false, error: 'Error al guardar en DB' };
    }
}

module.exports = { adquirirYGuardarDatos };