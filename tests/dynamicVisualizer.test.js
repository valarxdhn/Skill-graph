import { describe, expect, it, vi, beforeEach } from "vitest";
import { UniversalVisualSpecSchema } from "../src/lib/visualization/universalSpec.js";
import { SourceChatRequestSchema } from "../src/lib/schemas.js";

const mockGenerateJSON = vi.fn();
const mockRetrieveSources = vi.fn();

vi.mock("../src/lib/aiClient.js", () => ({
  generateJSON: (...args) => mockGenerateJSON(...args),
}));

vi.mock("../src/lib/knowledgeSources.js", () => ({
  retrieveLearningSources: (...args) => mockRetrieveSources(...args),
}));

function buildValidSpec(overrides = {}) {
  return {
    kind: "universal-scene",
    title: "CRISPR-Cas9 Gene Editing",
    topic: "CRISPR-Cas9",
    learningObjective: "Understand how guide RNA directs Cas9 to cleave target DNA.",
    explanation: "Guide RNA pairs with a complementary DNA sequence so Cas9 makes a targeted cut.",
    approach: "process-simulation",
    layout: "flow-horizontal",
    accessibilityDescription: "Diagram showing guide RNA, Cas9 enzyme, and target DNA.",
    containers: [{ id: "cell", label: "Cell Nucleus", colorTone: "info" }],
    objects: [
      { id: "grna", label: "Guide RNA", kind: "pill", containerId: "cell", value: "AUGC" },
      { id: "cas9", label: "Cas9 Enzyme", kind: "process", containerId: "cell", value: "Idle" },
      { id: "dna", label: "Target DNA", kind: "data", containerId: "cell", value: "Intact" },
    ],
    relationships: [
      { from: "grna", to: "cas9", label: "loads into", style: "solid", kind: "data" },
      { from: "cas9", to: "dna", label: "cleaves", style: "dashed", kind: "flow" },
    ],
    parameters: [{ id: "matchLen", label: "Match Length", min: 10, max: 24, step: 1, defaultValue: 20, unit: "bp" }],
    initialState: { summary: "Cas9 and guide RNA are unbound.", variables: { bound: false } },
    steps: [
      {
        id: "s1",
        title: "Guide RNA binds Cas9",
        whatChanged: "Cas9 transitions from Idle to Armed.",
        whyItChanged: "Guide RNA forms a ribonucleoprotein complex with Cas9.",
        whatToNotice: "Guide RNA sequence remains exposed for matching.",
        conceptLink: "Programmable targeting separates recognition from cutting.",
        whatHappensNext: "Cas9 scans target DNA for a PAM sequence.",
        activeObjectIds: ["grna", "cas9"],
        activeRelationshipIndexes: [0],
        objectUpdates: { cas9: { value: "Armed", state: "active" } },
        variables: { bound: true },
        output: "Complex formed",
      },
      {
        id: "s2",
        title: "Targeted DNA cleavage",
        whatChanged: "Target DNA transitions from Intact to Cleaved.",
        whyItChanged: "Complementary base pairing activates Cas9 nuclease domains.",
        whatToNotice: "Only the matching locus is cut.",
        conceptLink: "Specificity comes from sequence complementarity.",
        whatHappensNext: "Cellular repair machinery repairs the break.",
        activeObjectIds: ["cas9", "dna"],
        activeRelationshipIndexes: [1],
        objectUpdates: { dna: { value: "Cleaved", state: "success" } },
        variables: { bound: true, cleaved: true },
        output: "Cut complete",
      },
    ],
    finalState: {
      summary: "Target DNA is cleaved at the programmed site.",
      takeaway: "Guide RNA directs Cas9 to any matching DNA sequence.",
    },
    ...overrides,
  };
}

describe("Dynamic AI-Powered Visual Learning Engine", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("validates open-ended non-curriculum specifications including 3D scenes", () => {
    const bioSpec = buildValidSpec();
    expect(UniversalVisualSpecSchema.safeParse(bioSpec).success).toBe(true);

    const scene3DSpec = buildValidSpec({
      title: "3D Transformer Attention",
      topic: "Self-Attention Mechanism",
      approach: "scene-3d",
      layout: "scene-3d",
      objects: [
        { id: "grna", label: "Query", kind: "cube", position: { x: 20, y: 40, z: -10 } },
        { id: "cas9", label: "Key", kind: "sphere", position: { x: 50, y: 50, z: 10 } },
        { id: "dna", label: "Value", kind: "cylinder", position: { x: 80, y: 40, z: 0 } },
      ],
    });
    expect(UniversalVisualSpecSchema.safeParse(scene3DSpec).success).toBe(true);
  });

  it("rejects executable markup, dangling references, and out-of-bounds object counts", () => {
    const xssSpec = buildValidSpec({ title: "<script>alert(1)</script>" });
    expect(UniversalVisualSpecSchema.safeParse(xssSpec).success).toBe(false);

    const badRefSpec = buildValidSpec({
      relationships: [{ from: "grna", to: "nonexistent", style: "solid", kind: "flow" }],
    });
    expect(UniversalVisualSpecSchema.safeParse(badRefSpec).success).toBe(false);

    const badStepRef = buildValidSpec();
    badStepRef.steps[0].objectUpdates = { ghost: { value: "x" } };
    expect(UniversalVisualSpecSchema.safeParse(badStepRef).success).toBe(false);

    const tooManyObjects = buildValidSpec({
      objects: Array.from({ length: 25 }, (_, i) => ({
        id: `obj-${i}`,
        label: `Obj ${i}`,
        kind: "box",
      })),
      relationships: [],
      steps: [
        {
          id: "s1",
          title: "Step 1",
          whatChanged: "Init",
          whyItChanged: "Init",
          whatToNotice: "Init",
          conceptLink: "Init",
          whatHappensNext: "Done",
          activeObjectIds: ["obj-0"],
          objectUpdates: {},
          variables: {},
          output: "",
        },
      ],
    });
    expect(UniversalVisualSpecSchema.safeParse(tooManyObjects).success).toBe(false);
  });

  it("generates dynamic visualizations via orchestrateDynamicVisualization and POST /api/teach/visualize", async () => {
    const spec = buildValidSpec();
    mockRetrieveSources.mockResolvedValue({
      sources: [{ title: "NIH CRISPR Overview", url: "https://example.org/crispr", excerpt: "Cas9..." }],
      warning: null,
    });
    mockGenerateJSON.mockResolvedValue({
      data: spec,
      provider: "gemini",
      model: "gemini-2.5-flash",
      usage: { totalTokens: 420 },
      usedFallback: false,
    });

    const { POST } = await import("../src/app/api/teach/visualize/route.js");
    const request = new Request("http://localhost/api/teach/visualize", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        topic: "CRISPR-Cas9",
        learnerLevel: "intermediate",
      }),
    });

    const response = await POST(request);
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json.success).toBe(true);
    expect(json.data.visualization.topic).toBe("CRISPR-Cas9");
    expect(json.data.traceKind).toBe("ai-dynamic-illustration");
    expect(json.data.provider).toBe("gemini");
  });

  it("stops before generation when source retrieval fails", async () => {
    mockRetrieveSources.mockRejectedValueOnce(new Error("Source offline"));
    const calls = mockGenerateJSON.mock.calls.length;
    const { POST } = await import("../src/app/api/teach/visualize/route.js");
    const response = await POST(new Request("http://localhost/api/teach/visualize", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({topic: "Binary Search"}),
    }));
    expect(response.status).toBe(503);
    expect(mockGenerateJSON).toHaveBeenCalledTimes(calls);
  });

  it("handles invalid requests and AI provider errors explicitly without faking presets", async () => {
    const { POST } = await import("../src/app/api/teach/visualize/route.js");

    const invalidReq = new Request("http://localhost/api/teach/visualize", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ topic: "x" }),
    });
    const invalidRes = await POST(invalidReq);
    expect(invalidRes.status).toBe(400);

    mockRetrieveSources.mockResolvedValue({ sources: [{title:"Raft", url:"https://example.org/raft", excerpt:"Raft consensus overview."}] });
    mockGenerateJSON.mockResolvedValue({ usedFallback: true, provider: "gemini" });

    const failReq = new Request("http://localhost/api/teach/visualize", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ topic: "Raft Consensus Protocol" }),
    });
    const failRes = await POST(failReq);
    const failJson = await failRes.json();
    expect(failRes.status).toBe(503);
    expect(failJson.success).toBe(false);
  });

  it("accepts optional visualizationContext in SourceChatRequestSchema", () => {
    const parsed = SourceChatRequestSchema.safeParse({
      topic: "CRISPR-Cas9",
      question: "Why did Cas9 change to Armed?",
      visualizationContext: {
        title: "CRISPR-Cas9 Gene Editing",
        approach: "process-simulation",
        stepIndex: 0,
        stepTitle: "Guide RNA binds Cas9",
        whatChanged: "Cas9 transitions from Idle to Armed.",
        whyItChanged: "Guide RNA forms a ribonucleoprotein complex.",
        selectedObject: "Cas9 Enzyme = Armed",
      },
    });
    expect(parsed.success).toBe(true);
  });
});
