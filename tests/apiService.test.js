import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, getCareers, getQuestions, getSkills } from "../src/services/api.js";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("API service", () => {
  it("uses relative endpoints and returns the data envelope", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      Response.json({ success: true, data: [{ id: "javascript" }], error: null })
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(getSkills()).resolves.toEqual([{ id: "javascript" }]);
    expect(fetchMock).toHaveBeenCalledWith("/api/skills", {
      headers: { Accept: "application/json" },
    });

    fetchMock.mockResolvedValue(
      Response.json({ success: true, data: [{ id: "backend-developer" }], error: null })
    );
    await expect(getCareers()).resolves.toEqual([{ id: "backend-developer" }]);

    fetchMock.mockResolvedValue(
      Response.json({ success: true, data: { skillId: "sql", questions: [] }, error: null })
    );
    await getQuestions("sql/reports");
    expect(fetchMock).toHaveBeenLastCalledWith("/api/questions/sql%2Freports", {
      headers: { Accept: "application/json" },
    });
  });

  it("surfaces API errors and network failures as useful ApiError values", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json(
          {
            success: false,
            data: null,
            error: { code: "NOT_FOUND", message: "No questions found." },
          },
          { status: 404 }
        )
      )
    );
    await expect(getSkills()).rejects.toMatchObject({
      name: "ApiError",
      code: "NOT_FOUND",
      status: 404,
      message: "No questions found.",
    });

    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    await expect(getSkills()).rejects.toMatchObject({
      name: "ApiError",
      code: "NETWORK_ERROR",
      status: 0,
    });
  });

  it("rejects malformed responses and empty question ids", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("not json", { status: 200 })));
    await expect(getSkills()).rejects.toBeInstanceOf(ApiError);

    await expect(getQuestions("  ")).rejects.toMatchObject({
      code: "INVALID_SKILL_ID",
      status: 400,
    });
  });
});
