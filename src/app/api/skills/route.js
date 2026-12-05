import skills from "@/data/skills.json";
import { errorResponse, successResponse } from "@/lib/apiResponse.js";
import { SkillsFileSchema } from "@/lib/schemas.js";

export async function GET() {
  try {
    const result = SkillsFileSchema.safeParse(skills);
    if (!result.success) {
      return errorResponse(
        "INVALID_SERVER_DATA",
        "The skills catalogue is temporarily unavailable.",
        500
      );
    }
    return successResponse(result.data);
  } catch {
    return errorResponse("INTERNAL_ERROR", "An unexpected server error occurred.", 500);
  }
}
