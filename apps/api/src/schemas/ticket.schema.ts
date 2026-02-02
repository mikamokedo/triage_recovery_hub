import { z } from "zod";
import { TicketStatus } from "@triage/db";

// Request validation schema for creating a ticket
export const createTicketSchema = z.object({
  title: z.string().min(1, "Title is required").max(200, "Title too long"),
  description: z.string().optional(),
});

export type CreateTicketInput = z.infer<typeof createTicketSchema>;

// Request validation schema for updating a ticket (agent actions)
export const updateTicketSchema = z.object({
  draftResponse: z.string().optional(),
  status: z.nativeEnum(TicketStatus).optional(),
});

export type UpdateTicketInput = z.infer<typeof updateTicketSchema>;

import { TicketCategory, UrgencyLevel } from "@triage/db";

// Request validation schema for filtering tickets
export const filterTicketSchema = z.object({
  page: z.number().int().positive().optional().default(1),
  limit: z.number().int().positive().max(100).optional().default(50),
  search: z.string().optional(),
  status: z.nativeEnum(TicketStatus).optional(),
  category: z.nativeEnum(TicketCategory).optional(),
  urgency: z.nativeEnum(UrgencyLevel).optional(),
  sentiment: z.number().min(0).max(10).optional(),
});

export type FilterTicketInput = z.infer<typeof filterTicketSchema>;
