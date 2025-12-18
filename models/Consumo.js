// models/Consumo.js
'use strict'
const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const ConsumoSchema = new Schema({
    timestamp: { type: Date, required: true, index: true }, 
    consumo_t: { type: Number, required: true },
    'consumo_t-1': { type: Number, required: true },
    'consumo_t-2': { type : Number, required: true },
    hora: { type: Number, required: true },
    dia_semana: { type: Number, required: true },
    mes: { type: Number, required: true },
    dia_mes: { type: Number, required: true }
});

module.exports = mongoose.model('Consumo', ConsumoSchema, 'consumos');