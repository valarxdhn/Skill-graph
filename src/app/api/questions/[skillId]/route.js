import skills from "@/data/skills.json";
import questions from "@/data/questions.json";
import { errorResponse, successResponse } from "@/lib/apiResponse.js";
import { QuestionsFileSchema, SkillIdSchema, SkillsFileSchema } from "@/lib/schemas.js";

export async function GET(request, { params }) {
  try {
    const { skillId } = await params;
    const idResult = SkillIdSchema.safeParse(skillId);
    if (!idResult.success) {
      return errorResponse("INVALID_SKILL_ID", "The skill id is invalid.", 400);
    }

    const skillsResult = SkillsFileSchema.safeParse(skills);
    const questionsResult = QuestionsFileSchema.safeParse(questions);
    if (!skillsResult.success || !questionsResult.success) {
      return errorResponse(
        "INVALID_SERVER_DATA",
        "The quiz catalogue is temporarily unavailable.",
        500
      );
    }

    const skill = skillsResult.data.find((item) => item.id === idResult.data);
    if (!skill) {
      return errorResponse("SKILL_NOT_FOUND", "No skill exists with that id.", 404);
    }
    if (!skill.quizzable) {
      return errorResponse("SKILL_NOT_QUIZZABLE", "This skill does not have a quiz.", 422);
    }

    const url = new URL(request.url);
    const countValue = Number(url.searchParams.get("count") || 5);
    const count = Number.isInteger(countValue) && countValue > 0 ? Math.min(countValue, 20) : 5;
    const excluded = new Set(
      (url.searchParams.get("exclude") || "")
        .split(",")
        .map((id) => id.trim())
        .filter(Boolean)
    );

    let available = questionsResult.data.filter(
      (question) => question.skill === idResult.data && !excluded.has(question.id)
    );
    if (available.length < count) {
      available = questionsResult.data.filter((question) => question.skill === idResult.data);
    }
    if (available.length === 0) {
      return errorResponse("QUESTIONS_NOT_FOUND", "No questions are available for this skill.", 404);
    }

    const difficultyOrder = { easy: 0, medium: 1, hard: 2 };
    const mixed = [...available].sort((a, b) => {
      if (a.difficulty === b.difficulty) return a.id.localeCompare(b.id);
      return difficultyOrder[a.difficulty] - difficultyOrder[b.difficulty];
    });
    const selected = mixed.slice(0, Math.min(count, available.length)).map((question) => ({
      id: question.id,
      skillId: question.skill,
      difficulty: question.difficulty,
      prompt: question.prompt,
      options: question.options.map((option) => option.text),
    }));

    return successResponse({ skillId: idResult.data, questions: selected });
  } catch {
    return errorResponse("INTERNAL_ERROR", "An unexpected server error occurred.", 500);
  }
}
