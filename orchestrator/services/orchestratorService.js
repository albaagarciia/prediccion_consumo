"use strict";

const axios = require("axios");
const PredictionResult = require("../models/PredictionResult");

const ACQUIRER_URL = process.env.ACQUIRER_URL || "http://acquirer:3001";
const PREDICTOR_URL = process.env.PREDICTOR_URL || "http://predictor:3002";
const ALIAS = "6339651";

/**
 * Main orchestration flow: acquire data → extract features → predict → save
 * @param {Date} targetDate - Target date for prediction
 * @returns {Object} { success, prediction, savedId }
 */
async function runPredictionFlow(targetDate) {
  console.log("[Orchestrator] Starting prediction flow");

  // Calculate time range for Kunna query
  const timeEnd = new Date(targetDate.getTime() - 1 * 60 * 60 * 1000);
  const timeStart = new Date(timeEnd.getTime() - 3 * 60 * 60 * 1000);

  console.log(`[Orchestrator] Time range: ${timeStart.toISOString()} to ${timeEnd.toISOString()}`);

  // 1. ACQUIRE: Get consumption data via REST
  const acquireUrl = `${ACQUIRER_URL}/api/consumos?start=${timeStart.toISOString()}&end=${timeEnd.toISOString()}`;
  console.log(`[Orchestrator] Calling Acquirer: ${acquireUrl}`);

  const acquireResponse = await axios.get(acquireUrl);
  const rawData = acquireResponse.data;

  if (!rawData || rawData.values.length === 0) {
    throw new Error("No consumption data returned from Acquirer");
  }

  console.log(`[Orchestrator] Received ${rawData.values.length} data points`);

  // 2. EXTRACT: Process features
  const { features, featureCount, dailyValues, daysUsed } = extractFeatures(rawData);

  if (features.length !== 7) {
    throw new Error(`Expected 7 features, got ${features.length}`);
  }

  // 3. PREDICT: Call predictor service via REST
  const predictUrl = `${PREDICTOR_URL}/api/v1/prediction`;
  console.log(`[Orchestrator] Calling Predictor: ${predictUrl}`);

  const predictResponse = await axios.post(predictUrl, {
    features: features,
    meta: { featureCount },
  });

  const prediction = predictResponse.data.prediction;
  console.log(`[Orchestrator] Prediction received: ${prediction}`);

  // 4. CHECK: If prediction already exists for this targetDate, return it
  const existing = await PredictionResult.findOne({ targetDate });
  if (existing) {
    console.log(`[Orchestrator] Prediction already exists for ${targetDate.toISOString()}, returning existing`);
    return {
      success: true,
      prediction: existing.predictionValue,
      savedId: existing._id,
      cached: true,
    };
  }

  // 5. SAVE: Store result in MongoDB
  const predictionDoc = new PredictionResult({
    targetDate,
    predictionValue: prediction,
    features,
    featureCount,
    scalerVersion: "v1.0",
    dailyValues,
    kunnaMeta: {
      alias: ALIAS,
      name: "1d",
      daysUsed,
    },
    fetchMeta: {
      timeStart,
      timeEnd,
      source: "Acquirer Service",
    },
  });

  const saved = await predictionDoc.save();
  console.log(`[Orchestrator] Result saved with ID: ${saved._id}`);

  return {
    success: true,
    prediction,
    savedId: saved._id,
    cached: false,
  };
}

/**
 * Extract 7 features from raw consumption data
 * @param {Object} rawData - { columns: [timestamps], values: [consumo_t] }
 * @returns {Object} { features, featureCount, dailyValues, daysUsed }
 */
function extractFeatures(rawData) {
  const consumptionValues = rawData.values.map((v) => parseFloat(v));

  if (consumptionValues.length < 3) {
    throw new Error("Need at least 3 consumption values for features");
  }

  // Last 3 consumption values
  const consumptionFeatures = consumptionValues.slice(-3);

  // Temporal features from last timestamp
  const lastTimestamp = new Date(rawData.columns.slice(-1)[0]);
  const hour = lastTimestamp.getHours();
  const dayOfWeek = lastTimestamp.getDay();
  const month = lastTimestamp.getMonth() + 1;
  const dayOfMonth = lastTimestamp.getDate();

  // 7 features: [3 consumption + 4 temporal]
  const features = [...consumptionFeatures, hour, dayOfWeek, month, dayOfMonth];

  return {
    features,
    featureCount: features.length,
    dailyValues: consumptionValues,
    daysUsed: rawData.columns,
  };
}

module.exports = { runPredictionFlow };
