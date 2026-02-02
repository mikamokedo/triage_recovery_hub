import { Queue, QueueOptions } from "bullmq";
import Redis from "ioredis";

export const connection = new Redis({
  host: process.env.REDIS_HOST || "localhost",
  port: parseInt(process.env.REDIS_PORT || "6379"),
  maxRetriesPerRequest: null,
});

const queueConfig: QueueOptions = {
  connection,
};

// Queue for LLM processing tasks
export const triageQueue = new Queue("triage", queueConfig);

// Add more queues as needed
