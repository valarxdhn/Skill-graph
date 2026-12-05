import { describe, expect, it } from "vitest";
import { errorResponse, successResponse } from "../src/lib/apiResponse.js";

describe("API response helpers", () => {
  it("returns the standardized successful JSON envelope", async () => {
    const response = successResponse({ skills: ["javascript"] });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      success: true,
      data: { skills: ["javascript"] },
      error: null,
    });
  });

  it.each([
    ["VALIDATION_ERROR", "Invalid request data", 400],
    ["NOT_FOUND", "Resource not found", 404],
    ["INTERNAL_ERROR", "An unexpected server error occurred.", 500],
  ])("returns a safe %s error envelope", async (code, message, status) => {
    const response = errorResponse(code, message, status);
    const body = await response.json();

    expect(response.status).toBe(status);
    expect(body).toEqual({
      success: false,
      data: null,
      error: { code, message },
    });
    expect(JSON.stringify(body)).not.toContain("stack");
  });
});
