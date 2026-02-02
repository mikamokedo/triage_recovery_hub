import { config } from "dotenv";
import { resolve } from "path";

// Load environment variables from monorepo root
// pnpm runs from apps/api, so go up 2 levels to reach root
config({ path: resolve(process.cwd(), "../..", ".env") });

import express from "express";
import cors from "cors";
import { ticketRouter } from "./routes/tickets";
import { errorHandler } from "./middleware/errorHandler";

const app = express();
const PORT = process.env.API_PORT || 3001;

// Middleware
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
    credentials: true,
  }),
);
app.use(express.json());

// Health check
app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

// Routes
app.use("/api/tickets", ticketRouter);

// Error handling
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`API server running on port ${PORT}`);
});
