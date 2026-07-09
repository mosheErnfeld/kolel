import "dotenv/config";
import { createApp } from "./app.js";
import pool from "./config/database.js";
import { initTablePrefixes } from "./utils/dbError.mapper.js";
import { startAutoExitJob } from "./jobs/auto-exit.job.js";

process.on("unhandledRejection", (reason) => {
  console.error("Unhandled Rejection:", reason);
});

process.on("uncaughtException", (err) => {
  console.error("Uncaught Exception:", err);
  process.exit(1);
});

await initTablePrefixes(pool);

const app = createApp();
const PORT = 3000;

const server = app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  startAutoExitJob();
});

server.on("error", (err) => {
  console.error("Server error:", err);
  process.exit(1);
});

