"use strict";

const express = require("express");
const path = require("path");
const mongoose = require("mongoose");
const orchestratorRoutes = require("./routes/orchestratorRoutes");

const PORT = process.env.ORCHESTRATOR_PORT || 8080;
const MONGO_URI = process.env.MONGO_URI || "mongodb://mongo:27017/sodDB";

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));
app.use("/api", orchestratorRoutes);

mongoose
  .connect(MONGO_URI, { serverSelectionTimeoutMS: 30000 })
  .then(() => {
    console.log("[Orchestrator] Connected to MongoDB");
    app.listen(PORT, () => {
      console.log(`[Orchestrator] Service running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error("[Orchestrator] MongoDB connection error:", err);
    process.exit(1);
  });
