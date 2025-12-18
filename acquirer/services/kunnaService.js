"use strict";

const Consumo = require("../models/Consumo");

/**
 * Fetches consumption data from MongoDB within a time range.
 * @param {Date} timeStart - Start of time range
 * @param {Date} timeEnd - End of time range
 * @returns {Object} { columns: [timestamps], values: [consumo_t values] }
 */
async function fetchKunna(timeStart, timeEnd) {
  const data = await Consumo.find({
    timestamp: {
      $gte: timeStart,
      $lte: timeEnd,
    },
  })
    .sort({ timestamp: 1 })
    .select("timestamp consumo_t")
    .lean()
    .exec();

  if (data.length === 0) {
    console.warn(
      `[KunnaService] No consumption data found between ${timeStart.toISOString()} and ${timeEnd.toISOString()}`
    );
    return { values: [], columns: [] };
  }

  const columns = data.map((doc) => doc.timestamp.toISOString());
  const values = data.map((doc) => doc.consumo_t);

  return { columns, values };
}

module.exports = { fetchKunna };
