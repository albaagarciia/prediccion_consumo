"use strict";

const express = require("express");
const mongoose = require("mongoose");
const acquireRoutes = require("./routes/acquireRoutes");

const PORT = process.env.ACQUIRER_PORT || 3001;
const MONGO_URI = process.env.MONGO_URI || "mongodb://mongo:27017/sodDB";

const app = express();
app.use(express.json());
app.use("/api", acquireRoutes);

mongoose
  .connect(MONGO_URI, { serverSelectionTimeoutMS: 30000 })
  .then(() => {
    console.log("[Acquirer] Connected to MongoDB");
    app.listen(PORT, () => {
      console.log(`[Acquirer] Service running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error("[Acquirer] MongoDB connection error:", err);
    process.exit(1);
  });
