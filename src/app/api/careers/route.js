import careers from "@/data/careers.json";
import { errorResponse, successResponse } from "@/lib/apiResponse.js";
import { CareersFileSchema } from "@/lib/schemas.js";

export async function GET() {
  try {
    const result = CareersFileSchema.safeParse(careers);
    if (!result.success) {
      return errorResponse(
        "INVALID_SERVER_DATA",
        "The careers catalogue is temporarily unavailable.",
        500
      );
    }
    return successResponse(result.data);
  } catch {
    return errorResponse("INTERNAL_ERROR", "An unexpected server error occurred.", 500);
  }
}
