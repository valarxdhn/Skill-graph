import { describe, expect, it } from "vitest";
import { MAX_RESUME_LENGTH, sanitizeResumeText } from "../src/lib/sanitize.js";

describe("sanitize", () => {
  it("strips emails, phone numbers, URLs, and street addresses while preserving skills", () => {
    const raw = `
      Alex Student
      123 Main Street, Apt 4B
      Email: alex.student@example.com
      Phone: +1 (555) 234-5678
      GitHub: https://github.com/alexstudent
      LinkedIn: linkedin.com/in/alexstudent
      Skills: Python, JavaScript, React, SQL, 2025 graduate
    `;
    const cleaned = sanitizeResumeText(raw);

    expect(cleaned).not.toContain("alex.student@example.com");
    expect(cleaned).not.toContain("555");
    expect(cleaned).not.toContain("234-5678");
    expect(cleaned).not.toContain("https://github.com");
    expect(cleaned).not.toContain("linkedin.com");
    expect(cleaned).not.toContain("123 Main Street");
    expect(cleaned).toContain("Python, JavaScript, React, SQL");
    expect(cleaned).toContain("2025");
  });

  it("caps output at MAX_RESUME_LENGTH and is idempotent", () => {
    const longText = "Python JavaScript React ".repeat(600);
    const once = sanitizeResumeText(longText);
    const twice = sanitizeResumeText(once);

    expect(once.length).toBeLessThanOrEqual(MAX_RESUME_LENGTH);
    expect(twice).toBe(once);
  });

  it("handles empty and non-string inputs safely", () => {
    expect(sanitizeResumeText("")).toBe("");
    expect(sanitizeResumeText(null)).toBe("");
    expect(sanitizeResumeText(undefined)).toBe("");
  });
});
