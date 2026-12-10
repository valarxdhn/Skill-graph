import { z } from "zod";

const SAFE_TEXT_REGEX = /(<script|javascript:|onerror\s*=|onload\s*=|<iframe)/i;

function safeString(minLen, maxLen) {
  return z
    .string()
    .trim()
    .min(minLen)
    .max(maxLen)
    .refine((val) => !SAFE_TEXT_REGEX.test(val), {
      message: "Executable or unsafe markup is not permitted in visualization specs.",
    });
}

const PrimitiveValueSchema = z.union([
  z.string().max(120),
  z.number().finite(),
  z.boolean(),
]);

export const VisualContainerSchema = z
  .object({
    id: safeString(1, 40),
    label: safeString(1, 80),
    description: safeString(1, 200).optional(),
    colorTone: z.enum(["neutral", "accent", "info", "success", "warning"]).default("neutral"),
  })
  .strict();

export const VisualObjectSchema = z
  .object({
    id: safeString(1, 40),
    label: safeString(1, 80),
    kind: z
      .enum([
        "node",
        "box",
        "circle",
        "diamond",
        "pill",
        "data",
        "process",
        "math",
        "actor",
        "memory",
        "cube",
        "sphere",
        "cylinder",
        "plane",
      ])
      .default("box"),
    containerId: safeString(1, 40).nullable().optional(),
    value: PrimitiveValueSchema.optional(),
    subtitle: safeString(1, 120).optional(),
    properties: z.record(z.string().max(40), PrimitiveValueSchema).optional(),
    position: z
      .object({
        x: z.number().finite().min(0).max(100),
        y: z.number().finite().min(0).max(100),
        z: z.number().finite().min(-50).max(50).optional(),
      })
      .strict()
      .optional(),
  })
  .strict();

export const VisualRelationshipSchema = z
  .object({
    id: safeString(1, 40).optional(),
    from: safeString(1, 40),
    to: safeString(1, 40),
    label: safeString(1, 80).optional(),
    style: z.enum(["solid", "dashed", "bidirectional"]).default("solid"),
    kind: z
      .enum(["flow", "pointer", "dependency", "inheritance", "data", "calls"])
      .default("flow"),
  })
  .strict();

export const VisualParameterSchema = z
  .object({
    id: safeString(1, 40),
    label: safeString(1, 60),
    min: z.number().finite(),
    max: z.number().finite(),
    step: z.number().finite().positive().default(1),
    defaultValue: z.number().finite(),
    unit: safeString(1, 20).optional(),
  })
  .strict()
  .refine((p) => p.min <= p.defaultValue && p.defaultValue <= p.max, {
    message: "Parameter defaultValue must lie within [min, max].",
  });

export const VisualObjectUpdateSchema = z
  .object({
    value: PrimitiveValueSchema.optional(),
    subtitle: safeString(1, 120).optional(),
    state: z
      .enum(["default", "active", "changed", "dimmed", "error", "success"])
      .optional(),
    position: z
      .object({
        x: z.number().finite().min(0).max(100),
        y: z.number().finite().min(0).max(100),
        z: z.number().finite().min(-50).max(50).optional(),
      })
      .strict()
      .optional(),
    properties: z.record(z.string().max(40), PrimitiveValueSchema).optional(),
  })
  .strict();

export const VisualStepSchema = z
  .object({
    id: safeString(1, 40),
    title: safeString(1, 100),
    whatChanged: safeString(1, 280),
    whyItChanged: safeString(1, 280),
    whatToNotice: safeString(1, 280),
    conceptLink: safeString(1, 280),
    whatHappensNext: safeString(1, 280),
    activeObjectIds: z.array(safeString(1, 40)).max(24).default([]),
    activeRelationshipIndexes: z.array(z.number().int().min(0).max(31)).max(32).default([]),
    objectUpdates: z.record(z.string().max(40), VisualObjectUpdateSchema).default({}),
    variables: z.record(z.string().max(40), PrimitiveValueSchema).default({}),
    output: safeString(0, 200).default(""),
  })
  .strict();

export const UniversalVisualSpecSchema = z
  .object({
    kind: z.literal("universal-scene").default("universal-scene"),
    title: safeString(1, 120),
    topic: safeString(1, 120),
    learningObjective: safeString(1, 240),
    explanation: safeString(1, 1500),
    approach: z
      .enum([
        "diagram",
        "relationship-map",
        "state-timeline",
        "data-flow",
        "spatial-2d",
        "memory-model",
        "comparison",
        "process-simulation",
        "mathematical-derivation",
        "scene-3d",
      ])
      .default("diagram"),
    layout: z
      .enum([
        "flow-horizontal",
        "flow-vertical",
        "hierarchy",
        "network",
        "grid",
        "timeline",
        "comparison",
        "spatial-2d",
        "scene-3d",
      ])
      .default("flow-horizontal"),
    accessibilityDescription: safeString(1, 500),
    containers: z.array(VisualContainerSchema).max(8).default([]),
    objects: z.array(VisualObjectSchema).min(1).max(24),
    relationships: z.array(VisualRelationshipSchema).max(32).default([]),
    parameters: z.array(VisualParameterSchema).max(4).default([]),
    initialState: z
      .object({
        summary: safeString(1, 240),
        variables: z.record(z.string().max(40), PrimitiveValueSchema).default({}),
      })
      .strict(),
    steps: z.array(VisualStepSchema).min(1).max(14),
    finalState: z
      .object({
        summary: safeString(1, 240),
        takeaway: safeString(1, 280),
      })
      .strict(),
  })
  .strict()
  .superRefine((spec, ctx) => {
    const containerIds = new Set();
    for (const container of spec.containers) {
      if (containerIds.has(container.id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Duplicate container id: ${container.id}`,
        });
      }
      containerIds.add(container.id);
    }

    const objectIds = new Set();
    for (const obj of spec.objects) {
      if (objectIds.has(obj.id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Duplicate object id: ${obj.id}`,
        });
      }
      objectIds.add(obj.id);
      if (obj.containerId && !containerIds.has(obj.containerId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Object '${obj.id}' references unknown container '${obj.containerId}'.`,
        });
      }
    }

    spec.relationships.forEach((rel, index) => {
      if (!objectIds.has(rel.from)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Relationship[${index}].from references unknown object '${rel.from}'.`,
        });
      }
      if (!objectIds.has(rel.to)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Relationship[${index}].to references unknown object '${rel.to}'.`,
        });
      }
    });

    spec.steps.forEach((step, stepIndex) => {
      for (const activeId of step.activeObjectIds) {
        if (!objectIds.has(activeId)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Step[${stepIndex}] activeObjectIds references unknown object '${activeId}'.`,
          });
        }
      }
      for (const updatedId of Object.keys(step.objectUpdates || {})) {
        if (!objectIds.has(updatedId)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Step[${stepIndex}] objectUpdates references unknown object '${updatedId}'.`,
          });
        }
      }
      for (const relIdx of step.activeRelationshipIndexes || []) {
        if (relIdx >= spec.relationships.length) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Step[${stepIndex}] activeRelationshipIndexes out of bounds: ${relIdx}.`,
          });
        }
      }
    });
  });

export const DynamicVisualizeRequestSchema = z
  .object({
    language: z.enum(["general","java","python","javascript","sql"]).default("general"),
    topic: safeString(2, 120),
    subject: safeString(1, 80).optional(),
    learnerLevel: z.enum(["beginner", "intermediate", "advanced"]).default("beginner"),
    learningObjective: safeString(1, 240).optional(),
    lessonTitle: safeString(1, 140).optional(),
    lessonExplanation: safeString(1, 3000).optional(),
    focusConcept: safeString(1, 200).optional(),
    visualStyleHint: safeString(1, 200).optional(),
    regenerate: z.boolean().default(false),
  })
  .strict();
