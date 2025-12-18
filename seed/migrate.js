/**
 * Migration script - Populates the database with seed data
 *
 * The orchestrator calculates:
 *   - targetDate = today 00:00:00 (or tomorrow if hour >= 23)
 *   - timeEnd = targetDate - 1h
 *   - timeStart = targetDate - 4h
 *
 * So we need data in range [targetDate - 4h, targetDate - 1h]
 * For today's targetDate, that means: yesterday 20:00 to 23:00
 *
 * The seed data (consumos.json) contains full entries with timestamps.
 * This script adjusts those timestamps to be relative to today's targetDate.
 *
 * Usage:
 *   node migrate.js
 *
 * Environment:
 *   MONGO_URI - MongoDB connection string (default: mongodb://localhost:27017/sodDB)
 */

const mongoose = require("mongoose");
const seedData = require("./consumos.json");

const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/sodDB";

const consumoSchema = new mongoose.Schema({
  timestamp: Date,
  consumo_t: Number,
  "consumo_t-1": Number,
  "consumo_t-2": Number,
  hora: Number,
  dia_semana: Number,
  mes: Number,
  dia_mes: Number,
});

const Consumo = mongoose.model("Consumo", consumoSchema, "consumos");

async function migrate() {
  console.log("Connecting to MongoDB:", MONGO_URI);

  await mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 10000 });
  console.log("Connected to MongoDB");

  // Clear existing consumos
  const deleted = await Consumo.deleteMany({});
  console.log(`Deleted ${deleted.deletedCount} existing consumos`);

  // Calculate targetDate in UTC (same logic as orchestrator)
  const now = new Date();
  const currentHour = now.getUTCHours();

  let targetDate = new Date(now);
  if (currentHour >= 23) {
    targetDate.setUTCDate(now.getUTCDate() + 1);
  }
  targetDate.setUTCHours(0, 0, 0, 0);

  console.log(`Target date: ${targetDate.toISOString()}`);

  // Adjust timestamps from seed data to be relative to today's targetDate
  // Extract the hour from each seed timestamp and apply it to the day before targetDate
  const documents = seedData.map((item) => {
    const seedTimestamp = new Date(item.timestamp);
    const hour = seedTimestamp.getUTCHours();

    // Create timestamp for day before targetDate at the same hour
    const adjustedTimestamp = new Date(targetDate);
    adjustedTimestamp.setUTCDate(adjustedTimestamp.getUTCDate() - 1);
    adjustedTimestamp.setUTCHours(hour, 0, 0, 0);

    return {
      timestamp: adjustedTimestamp,
      consumo_t: item.consumo_t,
      "consumo_t-1": item["consumo_t-1"],
      "consumo_t-2": item["consumo_t-2"],
      hora: hour,
      dia_semana: adjustedTimestamp.getUTCDay(),
      mes: adjustedTimestamp.getUTCMonth() + 1,
      dia_mes: adjustedTimestamp.getUTCDate(),
    };
  });

  // Insert seed data
  const result = await Consumo.insertMany(documents);
  console.log(`Inserted ${result.length} consumos:`);

  result.forEach((doc) => {
    console.log(`  - ${doc.timestamp.toISOString()} : ${doc.consumo_t} kWh`);
  });

  // Also clear prediction results so fresh predictions can be made
  const PredictionResult = mongoose.model(
    "PredictionResult",
    new mongoose.Schema({ targetDate: Date }),
    "predictionresults"
  );
  const deletedPredictions = await PredictionResult.deleteMany({});
  console.log(`Deleted ${deletedPredictions.deletedCount} existing predictions`);

  await mongoose.disconnect();
  console.log("\nMigration complete!");
}

migrate().catch((err) => {
  console.error("Migration failed:", err.message);
  process.exit(1);
});
