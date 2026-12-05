import { z } from "zod";

export const TraceRequestSchema = z
  .object({
    code: z.string().trim().min(1).max(2000),
    language: z.enum(["javascript", "python", "c", "cpp", "java"]).default("javascript"),
    maxSteps: z.number().int().min(1).max(200).default(100),
  })
  .strict();

export const TraceEventSchema = z
  .object({
    step: z.number().int().min(1),
    line: z.number().int().min(1),
    operation: z.string().min(1).max(120),
    variables: z.record(z.string().max(40), z.unknown()),
    dataStructures: z.record(z.string().max(40), z.array(z.unknown())).default({}),
    output: z.string().max(500),
    explanation: z.string().max(240),
    status: z.enum(["running", "returned", "completed", "error"]),
  })
  .strict();

export const TraceResultSchema = z
  .object({
    language: z.string(),
    traceKind: z.literal("controlled-interpreter"),
    totalSteps: z.number().int().min(0),
    truncated: z.boolean(),
    output: z.array(z.string()),
    events: z.array(TraceEventSchema),
  })
  .strict();
