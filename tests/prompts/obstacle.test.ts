import { describe, expect, it } from "vitest";
import type { HelperContext } from "@/lib/ai/helper";
import type { Obstacle } from "@/lib/ai/obstacle";
import type { Kata } from "@/lib/content/katas";
import type { ReviewRequest } from "@/lib/requests";
import { buildHelperPrompt } from "@/prompts/helper";
import { buildObstaclePrompt, obstacleBlock } from "@/prompts/obstacle";
import {
  buildReviewPrompt,
  reviewerObstacleSystemPrompt,
  reviewerSystemPrompt,
} from "@/prompts/review";

const kata: Kata = {
  id: "lunch-rush",
  title: "Lunch Rush",
  difficulty: "medium",
  context: "A chain of 40 sandwich shops wants online ordering.",
  requirements: ["Customers order online."],
  constraints: ["The company has a team of four developers."],
};

const obstacle: Obstacle = {
  title: "Two developers leave",
  situation: "Two of the developers leave next month.",
  grounded_in: "a team of four developers",
  design_question: "Which parts can two people still run?",
};

const submission: ReviewRequest = {
  kataId: kata.id,
  scope: "Ordering",
  characteristics: "Availability: shops must take orders",
  style: "Modular monolith",
  rationale: "One deployable unit.",
  diagramPng: "data:image/png;base64,AAAA",
  elements: [],
};

const context: HelperContext = {
  kind: "kata",
  kataId: kata.id,
  scope: "",
  notes: "",
  characteristics: "",
  style: "",
  rationale: "",
  elements: [],
};
const messages = [{ role: "user" as const, text: "Help" }];

describe("buildObstaclePrompt", () => {
  it("contains the kata and its difficulty", () => {
    const prompt = buildObstaclePrompt(kata, []);
    expect(prompt).toContain("Title: Lunch Rush");
    expect(prompt).toContain("Difficulty: medium");
    expect(prompt).toContain("- The company has a team of four developers.");
    expect(prompt).not.toContain("<already_used>");
  });

  it("lists the obstacles to avoid", () => {
    const prompt = buildObstaclePrompt(kata, ["Two developers leave"]);
    expect(prompt).toContain("<already_used>\n- Two developers leave\n</already_used>");
  });
});

describe("the prompts of an attempt with an obstacle", () => {
  it("adds the obstacle to the review prompt, and changes nothing else", () => {
    const without = buildReviewPrompt(kata, submission);
    const withObstacle = buildReviewPrompt(kata, { ...submission, obstacle });
    expect(without).not.toContain("<obstacle>");
    expect(withObstacle).toContain("Question for the design: Which parts can two people");
    expect(withObstacle.replace(obstacleBlock(obstacle), "")).toBe(without);
  });

  it("adds the obstacle to the help chat prompt, and changes nothing else", () => {
    const without = buildHelperPrompt(context, kata, messages);
    const withObstacle = buildHelperPrompt({ ...context, obstacle }, kata, messages);
    expect(without).not.toContain("<obstacle>");
    expect(withObstacle.replace(obstacleBlock(obstacle), "")).toBe(without);
  });

  it("keeps the critic rules and adds the obstacle dimension", () => {
    expect(reviewerObstacleSystemPrompt.startsWith(reviewerSystemPrompt)).toBe(true);
    expect(reviewerObstacleSystemPrompt).toContain('the id "obstacle"');
  });
});
