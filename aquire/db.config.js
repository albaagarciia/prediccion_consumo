const mongoose = require('mongoose');
const dbUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/SOD_DB';

const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI || 'mongodb://mongo:27017/sodDB');
        console.log('Conexión a la base de datos establecida');
    } catch (err) {
        console.error('Error al conectar a la base de datos:', err.message);
        process.exit(1); // Sale del proceso si la conexión falla
    }
};

module.exports = connectDB;