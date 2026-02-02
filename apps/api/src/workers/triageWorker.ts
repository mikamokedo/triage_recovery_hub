import { config } from "dotenv";
import { resolve } from "path";

// Load environment variables from monorepo root
// pnpm runs from apps/api, so go up 2 levels to reach root
config({ path: resolve(process.cwd(), "../..", ".env") });

import { Worker, Job } from "bullmq";
import { ticketService } from "../services/ticket.service";
import { processWithAI } from "../services/triageAI.service";
import { MAX_ATTEMPTS } from "../utils/constants/worker";
import { connection } from "../queues";

// Job payload type
type TriageJobData = {
  ticketId: string;
};

// Worker for processing triage jobs
export const triageWorker = new Worker<TriageJobData>(
  "triage",
  async (job: Job<TriageJobData>) => {
    const { ticketId } = job.data;
    console.log(`Processing ticket ${ticketId} (job ${job.id})`);

    try {
      // 1. Get the ticket from database
      const ticket = await ticketService.findById(ticketId);

      // 2. Call LLM API with ticket.title and ticket.description
      const triageResult = await processWithAI(ticket.title, ticket.description || "");

      // 3. Update ticket with AI results
      await ticketService.applyTriageResult(ticketId, triageResult);

      console.log(`Ticket ${ticketId} processed successfully`);
      return { ticketId, status: "processed" };
    } catch (error) {
      console.error(`Failed to process ticket ${ticketId}:`, error);

      // Mark ticket as failed on final retry
      if (job.attemptsMade >= (job.opts.attempts || MAX_ATTEMPTS) - 1) {
        const errorMessage = error instanceof Error ? error.message : "Unknown error";
        await ticketService.markFailed(ticketId, errorMessage);
      }

      throw error; // Re-throw to trigger BullMQ retry
    }
  },
  {
    connection,
    concurrency: 5,
  },
);

triageWorker.on("completed", (job) => {
  console.log(`Job ${job.id} completed`);
});

triageWorker.on("failed", (job, err) => {
  console.error(`Job ${job?.id} failed:`, err.message);
});

// Graceful shutdown
process.on("SIGTERM", async () => {
  console.log("Shutting down worker...");
  await triageWorker.close();
  process.exit(0);
});
