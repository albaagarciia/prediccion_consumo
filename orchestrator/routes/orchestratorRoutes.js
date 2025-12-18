"use strict";

const express = require("express");
const router = express.Router();
const { runPredictionFlow } = require("../services/orchestratorService");

/**
 * POST /api/run
 * Triggers the prediction flow
 * Body (optional): { targetDate: ISO string }
 * Returns: { success, prediction, savedId }
 */
router.post("/run", async (req, res) => {
  try {
    let targetDate;

    if (req.body && req.body.targetDate) {
      targetDate = new Date(req.body.targetDate);
    } else {
      // Default: calculate based on current time
      const now = new Date();
      const currentHour = now.getHours();

      targetDate = new Date(now);
      if (currentHour >= 23) {
        targetDate.setDate(now.getDate() + 1);
      }
      targetDate.setHours(0, 0, 0, 0);
    }

    console.log(`[Orchestrator] Target date: ${targetDate.toISOString()}`);

    const result = await runPredictionFlow(targetDate);
    res.json(result);
  } catch (error) {
    console.error("[Orchestrator] Error:", error.message);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * GET /api/health
 * Health check endpoint
 */
router.get("/health", (req, res) => {
  res.json({ status: "OK", service: "orchestrator" });
});

module.exports = router;
