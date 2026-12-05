import { describe, expect, it } from "vitest";
import { GET as getCareers } from "../src/app/api/careers/route.js";
import { GET as getQuestions } from "../src/app/api/questions/[skillId]/route.js";
import { GET as getSkills } from "../src/app/api/skills/route.js";
import { POST as scoreAssessment } from "../src/app/api/assessment/score/route.js";
import { POST as extractResumeSkills } from "../src/app/api/extract-skills/route.js";
import { POST as generateRoadmap } from "../src/app/api/roadmap/route.js";
import questions from "../src/data/questions.json" with { type: "json" };

async function responseBody(response) {
  return response.json();
}

function questionRequest(skillId) {
  return getQuestions(new Request("http://localhost/api/questions/" + skillId), {
    params: Promise.resolve({ skillId }),
  });
}

describe("read-only API routes", () => {
  it("returns the skill and career catalogues in the common response format", async () => {
    const skillsResponse = await getSkills();
    const skillsBody = await responseBody(skillsResponse);
    expect(skillsResponse.status).toBe(200);
    expect(skillsBody.success).toBe(true);
    expect(skillsBody.data.some((skill) => skill.id === "javascript")).toBe(true);

    const careersResponse = await getCareers();
    const careersBody = await responseBody(careersResponse);
    expect(careersResponse.status).toBe(200);
    expect(careersBody.success).toBe(true);
    expect(careersBody.data.find((career) => career.id === "backend-developer").required.length)
      .toBeGreaterThanOrEqual(12);
  });

  describe("assessment scoring route", () => {
    it("scores submissions on the server and returns answer-safe per-question feedback", async () => {
      const sqlQuestions = questions.filter((question) => question.skill === "sql").slice(0, 5);
      const answers = sqlQuestions.map((question) => ({
        questionId: question.id,
        selectedIndex: question.answerIndex,
      }));
      const response = await scoreAssessment(
        new Request("http://localhost/api/assessment/score", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ skillId: "sql", answers }),
        })
      );
      const body = await responseBody(response);

      expect(response.status).toBe(200);
      expect(body.data).toMatchObject({
        correct: 5,
        total: 5,
        percent: 100,
        confidence: "Low confidence",
      });
      expect(body.data.results).toHaveLength(5);
      expect(body.data.results[0]).toMatchObject({ correct: true, misconception: null });
    });

    it("rejects invalid submissions and unknown questions", async () => {
      const invalidResponse = await scoreAssessment(
        new Request("http://localhost/api/assessment/score", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ skillId: "sql", answers: [] }),
        })
      );
      expect(invalidResponse.status).toBe(400);
      expect(await responseBody(invalidResponse)).toMatchObject({
        error: { code: "INVALID_REQUEST" },
      });

      const unknownResponse = await scoreAssessment(
        new Request("http://localhost/api/assessment/score", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            skillId: "sql",
            answers: [{ questionId: "not-a-question", selectedIndex: 0 }],
          }),
        })
      );
      expect(unknownResponse.status).toBe(404);
    });
  });

  it("returns public questions without answer keys or misconception metadata", async () => {
    const response = await questionRequest("sql");
    const body = await responseBody(response);

    expect(response.status).toBe(200);
    expect(body.data.skillId).toBe("sql");
    expect(body.data.questions.length).toBeGreaterThan(0);
    for (const question of body.data.questions) {
      expect(question).not.toHaveProperty("answerIndex");
      expect(question).not.toHaveProperty("explanation");
      expect(question).not.toHaveProperty("reviewed");
      expect(question.options.every((option) => typeof option === "string")).toBe(true);
      expect(JSON.stringify(question)).not.toContain("misconception");
    }
  });

  it("returns safe errors for malformed, unknown, and unquizzable skill ids", async () => {
    const malformedResponse = await questionRequest("SQL bad");
    const malformed = await responseBody(malformedResponse);
    expect(malformedResponse.status).toBe(400);
    expect(malformed).toMatchObject({
      success: false,
      error: { code: "INVALID_SKILL_ID" },
    });

    const unknownResponse = await questionRequest("not-in-catalogue");
    expect(unknownResponse.status).toBe(404);
    expect(await responseBody(unknownResponse)).toMatchObject({
      error: { code: "SKILL_NOT_FOUND" },
    });

    const emptyResponse = await questionRequest("react");
    expect(emptyResponse.status).toBe(422);
    expect(await responseBody(emptyResponse)).toMatchObject({
      error: { code: "SKILL_NOT_QUIZZABLE" },
    });
  });

  it("extracts resume skills with a deterministic fallback and privacy filtering", async () => {
    const response = await extractResumeSkills(
      new Request("http://localhost/api/extract-skills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: "I built React applications and wrote SQL queries for a database project.",
        }),
      })
    );
    const body = await responseBody(response);

    expect(response.status).toBe(200);
    expect(body.success).toBe(true);
    expect(body.data.usedFallback).toBe(true);
    expect(body.data.skills.map((skill) => skill.skillId)).toEqual(
      expect.arrayContaining(["react", "sql"])
    );
  });

  it("builds a deterministic prerequisite-aware roadmap", async () => {
    const response = await generateRoadmap(
      new Request("http://localhost/api/roadmap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          careerId: "backend-developer",
          verified: [],
          partial: [],
          missing: ["sql"],
        }),
      })
    );
    const body = await responseBody(response);

    expect(response.status).toBe(200);
    expect(body.success).toBe(true);
    expect(body.data.steps.length).toBeGreaterThan(0);
    expect(body.data.steps.map((step) => step.skillId)).toContain("sql");
  });
});
