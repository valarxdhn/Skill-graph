import questions from "@/data/questions.json";
import skills from "@/data/skills.json";
import { errorResponse, successResponse } from "@/lib/apiResponse.js";
import { AssessmentScoreRequestSchema, QuestionsFileSchema, SkillsFileSchema } from "@/lib/schemas.js";
import { computeQuizPercent, getConfidenceLabel } from "@/lib/scoring.js";

export async function POST(request) {
  try {
    let body;
    try {
      body = await request.json();
    } catch {
      return errorResponse("INVALID_REQUEST", "The request body must be valid JSON.", 400);
    }

    const requestResult = AssessmentScoreRequestSchema.safeParse(body);
    if (!requestResult.success) {
      return errorResponse(
        "INVALID_REQUEST",
        requestResult.error.issues[0]?.message || "The assessment submission is invalid.",
        400
      );
    }

    const skillsResult = SkillsFileSchema.safeParse(skills);
    const questionsResult = QuestionsFileSchema.safeParse(questions);
    if (!skillsResult.success || !questionsResult.success) {
      return errorResponse(
        "INVALID_SERVER_DATA",
        "The assessment catalogue is temporarily unavailable.",
        500
      );
    }

    const skill = skillsResult.data.find((item) => item.id === requestResult.data.skillId);
    if (!skill) {
      return errorResponse("SKILL_NOT_FOUND", "No skill exists with that id.", 404);
    }
    if (!skill.quizzable) {
      return errorResponse("SKILL_NOT_QUIZZABLE", "This skill does not have a quiz.", 422);
    }

    let correct = 0;
    const results = [];
    for (const answer of requestResult.data.answers) {
      const question = questionsResult.data.find(
        (item) => item.id === answer.questionId && item.skill === requestResult.data.skillId
      );
      if (!question) {
        return errorResponse("QUESTION_NOT_FOUND", "A submitted question is not in this quiz.", 404);
      }
      if (answer.selectedIndex >= question.options.length) {
        return errorResponse("INVALID_REQUEST", "A selected answer index is out of range.", 400);
      }
      const isCorrect = answer.selectedIndex === question.answerIndex;
      if (isCorrect) correct += 1;
      const selectedOption = question.options[answer.selectedIndex];
      results.push({
        questionId: question.id,
        correct: isCorrect,
        correctIndex: question.answerIndex,
        explanation: question.explanation,
        misconception: isCorrect ? null : selectedOption?.misconception || null,
      });
    }

    const total = results.length;
    return successResponse({
      correct,
      total,
      percent: computeQuizPercent(correct, total),
      confidence: getConfidenceLabel(total),
      results,
    });
  } catch {
    return errorResponse("INTERNAL_ERROR", "An unexpected server error occurred.", 500);
  }
}
