import { generateJSON } from "../../../../lib/aiClient.js";
import { errorResponse, successResponse } from "../../../../lib/apiResponse.js";
import { readJsonBody } from "../../../../lib/readJsonBody.js";
import { checkRequestLimit } from "../../../../lib/requestLimiter.js";
import { SourceChatRequestSchema, SourceChatResponseSchema } from "../../../../lib/schemas.js";
import { failureResponse, generationFailure } from "../../../../lib/teachingResponses.js";

export async function POST(request) {
  const limit = checkRequestLimit(request, "teach-chat");
  if (!limit.allowed) {
    return errorResponse(
      "REQUEST_RATE_LIMITED",
      "Too many tutor conversation requests. Please retry later.",
      429,
      { "Retry-After": String(limit.retryAfterSeconds) }
    );
  }

  let body;
  try {
    body = await readJsonBody(request);
  } catch (error) {
    return errorResponse(
      error.code || "INVALID_REQUEST",
      error.message || "Conversation request could not be read.",
      error.status || 400
    );
  }

  const parsed = SourceChatRequestSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse("INVALID_REQUEST", "Follow-up question does not match the supported contract.", 400);
  }

  try {
    const { topic, subject, question, lessonTitle, lessonExplanation, sources, conversation } =
      parsed.data;

    const system =
      "You are an experienced programming teacher answering a student's follow-up question about their current lesson and retrieved sources. Ground answers in the supplied sources whenever possible, cite their titles/URLs, and explicitly set groundedInSources=false if answering from general programming knowledge because the sources do not cover the question. Never invent citations or page numbers. Return only strict JSON.";

    const prompt = JSON.stringify({
      task: "Answer the student's follow-up question clearly and concisely.",
      subject: subject || "Programming",
      topic,
      lessonTitle: lessonTitle || topic,
      lessonExplanation: lessonExplanation || "",
      studentQuestion: question,
      recentConversation: conversation.slice(-6),
      retrievedSources: sources.map((s) => ({
        title: s.title,
        url: s.url,
        excerpt: s.excerpt.slice(0, 1500),
      })),
      outputSchema: {
        answer: "string (1-2000 chars)",
        groundedInSources: "boolean",
        citations: ["0 to 5 source titles or URLs used"],
        sourceNote: "string explaining whether this answer comes from retrieved sources or general knowledge",
      },
    });

    const result = await generateJSON({
      task: "teaching_conversation",
      system,
      prompt,
      schema: SourceChatResponseSchema,
    });

    if (result.usedFallback) {
      return failureResponse(
        generationFailure(result),
        "AI_UNAVAILABLE",
        "Could not generate a follow-up answer."
      );
    }

    return successResponse(result.data);
  } catch (error) {
    return failureResponse(error, "TEACHING_UNAVAILABLE", "Tutor conversation is temporarily unavailable.");
  }
}
