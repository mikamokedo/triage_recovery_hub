import { generateObject } from "ai";
import { openai } from "@ai-sdk/openai";
import type { TriageResult } from "./ticket.service";
import { triageResponseSchema, toTriageResult, type TriageResponseRaw } from "../schemas/triage.schema";
import { SYSTEM_PROMPT } from "../utils/constants/worker";

export async function processWithAI(title: string, description: string): Promise<TriageResult> {
  const userContent = description ? `Title: ${title}\n\nDescription: ${description}` : `Title: ${title}`;

  // @ts-expect-error TS2589: Type instantiation is excessively deep and possibly infinite
  const { object } = await generateObject({
    model: openai(process.env.OPENAI_MODEL || "gpt-4o-mini"),
    system: SYSTEM_PROMPT,
    prompt: userContent,
    schema: triageResponseSchema,
  });

  return toTriageResult(object as TriageResponseRaw);
}
