// models/PredictionResult.js
'use strict'
const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const PredictionResultSchema = new Schema({
    targetDate: { type: Date, required: true, index: true }, 
    predictionValue: { type: Number, required: true },
    features: { type: [Number], required: true }, // Array de las 7 features
    featureCount: { type: Number, required: true },
    scalerVersion: { type: String, required: true },
    dailyValues: { type: [Number] }, // Array de valores diarios
    kunnaMeta: {
        alias: String,
        name: String,
        daysUsed: [String] // Array de timestamps usados
    },
    fetchMeta: {
        timeStart: Date,
        timeEnd: Date,
        source: String
    }
});

// Mapea el modelo a la colección 'predictionresults'
module.exports = mongoose.model('PredictionResult', PredictionResultSchema, 'predictionresults');