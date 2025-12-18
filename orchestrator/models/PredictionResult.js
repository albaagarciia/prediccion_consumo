"use strict";

const mongoose = require("mongoose");

const predictionResultSchema = new mongoose.Schema(
  {
    targetDate: { type: Date, index: true },
    predictionValue: Number,
    features: [Number],
    featureCount: Number,
    scalerVersion: String,
    dailyValues: [Number],
    kunnaMeta: {
      alias: String,
      name: String,
      daysUsed: [String],
    },
    fetchMeta: {
      timeStart: Date,
      timeEnd: Date,
      source: String,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("PredictionResult", predictionResultSchema);
