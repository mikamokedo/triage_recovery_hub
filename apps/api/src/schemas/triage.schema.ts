import { z } from "zod";
import type { TicketCategory, UrgencyLevel } from "@triage/db";

// Raw AI response schema - validates structure and enum values
export const triageResponseSchema = z.object({
  category: z.enum(["BILLING", "TECHNICAL", "FEATURE_REQUEST"]),
  sentiment: z.number().int().min(1).max(10),
  urgency: z.enum(["HIGH", "MEDIUM", "LOW"]),
  draftResponse: z.string().min(1, "Draft response is required"),
});

export type TriageResponseRaw = z.infer<typeof triageResponseSchema>;

export function parseTriageResponse(raw: unknown): TriageResponseRaw {
  const result = triageResponseSchema.safeParse(raw);

  if (!result.success) {
    throw new Error(`Invalid AI triage response: ${result.error.message}`);
  }

  return result.data;
}

// Map validated raw response to TriageResult (ensures type compatibility with Prisma enums)
export function toTriageResult(raw: TriageResponseRaw): {
  category: TicketCategory;
  sentiment: number;
  urgency: UrgencyLevel;
  draftResponse: string;
} {
  return {
    category: raw.category as TicketCategory,
    urgency: raw.urgency as UrgencyLevel,
    sentiment: raw.sentiment,
    draftResponse: raw.draftResponse,
  };
}
