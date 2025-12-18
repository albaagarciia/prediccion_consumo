"use strict";

const express = require("express");
const router = express.Router();
const { fetchKunna } = require("../services/kunnaService");

/**
 * GET /api/consumos
 * Query params: start (ISO date), end (ISO date)
 * Returns: { columns: [timestamps], values: [consumption values] }
 */
router.get("/consumos", async (req, res) => {
  try {
    const { start, end } = req.query;

    if (!start || !end) {
      return res.status(400).json({
        error: "Missing required query parameters: start, end",
      });
    }

    const timeStart = new Date(start);
    const timeEnd = new Date(end);

    if (isNaN(timeStart.getTime()) || isNaN(timeEnd.getTime())) {
      return res.status(400).json({
        error: "Invalid date format. Use ISO 8601 format.",
      });
    }

    const data = await fetchKunna(timeStart, timeEnd);
    res.json(data);
  } catch (error) {
    console.error("[Acquirer] Error fetching consumption data:", error.message);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/health
 * Health check endpoint
 */
router.get("/health", (req, res) => {
  res.json({ status: "OK", service: "acquirer" });
});

module.exports = router;
