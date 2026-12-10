export class ApiError extends Error {
  constructor(message, { code = "API_ERROR", status = 0, retryAfterSeconds = null } = {}) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

function parseRetryAfter(response) {
  const raw = response.headers?.get?.("retry-after");
  if (!raw) return null;
  const num = Number(raw);
  return Number.isFinite(num) && num > 0 ? Math.ceil(num) : null;
}

async function requestData(path) {
  let response;
  try {
    response = await fetch(path, {
      headers: { Accept: "application/json" },
    });
  } catch (error) {
    throw new ApiError("Could not reach SkillGraph. Check your connection and retry.", {
      code: "NETWORK_ERROR",
    });
  }
  let payload;
  try {
    payload = await response.json();
  } catch (error) {
    throw new ApiError("SkillGraph returned an unreadable response. Please retry.", {
      code: "INVALID_RESPONSE",
      status: response.status,
    });
  }

  if (!payload || payload.success !== true || !response.ok) {
    throw new ApiError(
      payload?.error?.message || "SkillGraph could not complete this request.",
      {
        code: payload?.error?.code || "API_ERROR",
        status: response.status,
        retryAfterSeconds: parseRetryAfter(response),
      }
    );
  }

  return payload.data;
}

async function postData(path, body) {
  let response;
  try {
    response = await fetch(path, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch (error) {
    throw new ApiError("Could not reach SkillGraph. Check your connection and retry.", {
      code: "NETWORK_ERROR",
    });
  }

  let payload;
  try {
    payload = await response.json();
  } catch (error) {
    throw new ApiError("SkillGraph returned an unreadable response. Please retry.", {
      code: "INVALID_RESPONSE",
      status: response.status,
    });
  }

  if (!payload || payload.success !== true || !response.ok) {
    throw new ApiError(payload?.error?.message || "SkillGraph could not score this assessment.", {
      code: payload?.error?.code || "API_ERROR",
      status: response.status,
      retryAfterSeconds: parseRetryAfter(response),
    });
  }
  return payload.data;
}

export function getSkills() {
  return requestData("/api/skills");
}

export function getCareers() {
  return requestData("/api/careers");
}

export function getQuestions(skillId, { count = 5, exclude = [] } = {}) {
  if (typeof skillId !== "string" || !skillId.trim()) {
    return Promise.reject(
      new ApiError("A valid skill id is required.", { code: "INVALID_SKILL_ID", status: 400 })
    );
  }
  const params = new URLSearchParams();
  if (count !== 5) params.set("count", String(count));
  if (exclude.length) params.set("exclude", exclude.join(","));
  const query = params.toString();
  return requestData(
    `/api/questions/${encodeURIComponent(skillId)}${query ? `?${query}` : ""}`
  );
}

export function scoreAssessment(skillId, answers) {
  return postData("/api/assessment/score", { skillId, answers });
}

export function extractResumeSkills(text) {
  return postData("/api/extract-skills", { text });
}

export function generateRoadmap({ careerId, verified, partial, missing }) {
  return postData("/api/roadmap", { careerId, verified, partial, missing });
}

export function generateTeachingLesson(input) {
  return postData("/api/teach", input);
}

export function submitTeachingAnswer(input) {
  return postData("/api/teach/feedback", input);
}

export function searchLearningSources(topic, language = "javascript") {
  const params = new URLSearchParams({ topic, language });
  return requestData(`/api/knowledge?${params.toString()}`);
}

export function runControlledTrace({ code, language = "javascript", maxSteps = 100 }) {
  return postData("/api/trace", { code, language, maxSteps });
}

export function generateDynamicQuiz(input) {
  return postData("/api/teach/quiz", input);
}

export function scoreDynamicQuiz(input) {
  return postData("/api/teach/quiz/score", input);
}

export function askLessonFollowUp(input) {
  return postData("/api/teach/chat", input);
}

export function startConceptVideo(input) {
  return postData("/api/teach/video", input);
}

export function getConceptVideoStatus(jobId) {
  return requestData(`/api/teach/video/${encodeURIComponent(jobId)}?mode=status`);
}

export function generateDynamicVisualization(input) {
  return postData("/api/teach/visualize", input);
}
