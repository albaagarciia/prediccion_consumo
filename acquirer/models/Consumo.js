"use strict";

const mongoose = require("mongoose");

const consumoSchema = new mongoose.Schema({
  timestamp: { type: Date, index: true },
  consumo_t: Number,
  "consumo_t-1": Number,
  "consumo_t-2": Number,
  hora: Number,
  dia_semana: Number,
  mes: Number,
  dia_mes: Number,
});

module.exports = mongoose.model("Consumo", consumoSchema, "consumos");
