import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Obstacle } from "@/lib/ai/obstacle";
import type { Review } from "@/lib/ai/rubric";
import { dimensions } from "@/lib/ai/rubric";
import { getKata } from "@/lib/content/katas";

const runModel = vi.hoisted(() => vi.fn());
vi.mock("@/lib/ai/model", () => ({ runModel }));

const KATA_ID = "lunch-rush";
let dir: string;

beforeEach(async () => {
  dir = await mkdtemp(path.join(os.tmpdir(), "charrette-obstacle-route-"));
  vi.spyOn(process, "cwd").mockReturnValue(dir);
  vi.resetModules();
  runModel.mockReset();
});

const obstacle: Obstacle = {
  title: "Two developers leave",
  situation: "Two of the developers leave next month.",
  grounded_in: "a team of four developers",
  design_question: "Which parts can two people still run?",
};

const post = (url: string, body: unknown) =>
  new Request(`http://localhost${url}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

const dimension = (id: string) => ({
  id,
  score: 3,
  evidence: "e",
  concept: "c",
  improvement: "i",
  example: "x",
  study: "none",
});
const review = (ids: string[]) =>
  ({
    summary: "s",
    dimensions: ids.map(dimension),
    strengths: [],
    top_risk: "r",
    defense_questions: [],
  }) as unknown as Review;
const baseIds = dimensions.map((item) => item.id);

const submission = {
  kataId: KATA_ID,
  scope: "Ordering",
  characteristics: "Availability",
  style: "Modular monolith",
  rationale: "One unit.",
  diagramPng: "data:image/png;base64,AAAA",
  elements: [],
};

// The dimension IDs that a review schema allows. The routes load their own copy of the schema.
const allowedIds = (schema: typeof import("@/lib/ai/rubric").reviewSchema) =>
  schema.properties.dimensions.items.properties.id.enum;

async function savedAttempt(id: string) {
  const file = path.join(dir, "data", "attempts", id, "attempt.json");
  return JSON.parse(await readFile(file, "utf8"));
}

describe("POST /api/obstacle", () => {
  it("returns an obstacle that quotes the kata", async () => {
    runModel.mockResolvedValue({ output: obstacle, model: "test" });
    const { POST } = await import("@/app/api/obstacle/route");
    const response = await POST(post("/api/obstacle", { kataId: KATA_ID }));
    expect(response.status).toBe(200);
    expect((await response.json()).obstacle).toEqual(obstacle);
    expect(runModel.mock.calls[0][0].prompt).toContain(`Title: ${getKata(KATA_ID)?.title}`);
  });

  it("answers 502 when the obstacle does not quote the kata", async () => {
    const invented = { ...obstacle, grounded_in: "the hospital has three wards" };
    runModel.mockResolvedValue({ output: invented, model: "test" });
    const { POST } = await import("@/app/api/obstacle/route");
    const response = await POST(post("/api/obstacle", { kataId: KATA_ID }));
    expect(response.status).toBe(502);
    expect((await response.json()).error).toContain("did not tie the obstacle");
  });

  it("answers 404 for an unknown kata and does not call the model", async () => {
    const { POST } = await import("@/app/api/obstacle/route");
    const response = await POST(post("/api/obstacle", { kataId: "no-such-kata" }));
    expect(response.status).toBe(404);
    expect(runModel).not.toHaveBeenCalled();
  });

  it("avoids the obstacles of this session and of past attempts of this kata", async () => {
    const attemptDir = path.join(dir, "data", "attempts", "1-past");
    await mkdir(attemptDir, { recursive: true });
    await writeFile(
      path.join(attemptDir, "attempt.json"),
      JSON.stringify({
        id: "1-past",
        kataId: KATA_ID,
        createdAt: "2026-11-20T00:00:00.000Z",
        obstacle: { ...obstacle, title: "A past obstacle" },
      }),
    );
    runModel.mockResolvedValue({ output: obstacle, model: "test" });
    const { POST } = await import("@/app/api/obstacle/route");
    await POST(post("/api/obstacle", { kataId: KATA_ID, avoid: ["A session obstacle"] }));
    const { prompt } = runModel.mock.calls[0][0];
    expect(prompt).toContain("- A session obstacle\n- A past obstacle");
  });
});

describe("POST /api/review with an obstacle", () => {
  it("grades the obstacle and saves it with the attempt", async () => {
    runModel.mockResolvedValue({ output: review([...baseIds, "obstacle"]), model: "test" });
    const { POST } = await import("@/app/api/review/route");
    const response = await POST(post("/api/review", { ...submission, obstacle }));
    expect(response.status).toBe(200);
    const call = runModel.mock.calls[0][0];
    expect(allowedIds(call.schema)).toEqual([...baseIds, "obstacle"]);
    expect(call.prompt).toContain("<obstacle>");
    const { id } = await response.json();
    expect((await savedAttempt(id)).obstacle).toEqual(obstacle);
  });

  it("answers 502 when the model does not grade the obstacle", async () => {
    runModel.mockResolvedValue({ output: review(baseIds), model: "test" });
    const { POST } = await import("@/app/api/review/route");
    const response = await POST(post("/api/review", { ...submission, obstacle }));
    expect(response.status).toBe(502);
    expect((await response.json()).error).toContain("did not grade the obstacle");
  });

  it("keeps the usual schema for an attempt with no obstacle", async () => {
    runModel.mockResolvedValue({ output: review(baseIds), model: "test" });
    const { POST } = await import("@/app/api/review/route");
    const response = await POST(post("/api/review", submission));
    expect(response.status).toBe(200);
    expect(allowedIds(runModel.mock.calls[0][0].schema)).toEqual(baseIds);
  });

  it("rejects an obstacle with a missing field", async () => {
    const { POST } = await import("@/app/api/review/route");
    const response = await POST(
      post("/api/review", { ...submission, obstacle: { title: "Only a title" } }),
    );
    expect(response.status).toBe(400);
    expect(runModel).not.toHaveBeenCalled();
  });
});
