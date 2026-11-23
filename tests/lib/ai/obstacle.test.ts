import { describe, expect, it } from "vitest";
import { isGroundedInKata, isObstacle, parseObstacle, type Obstacle } from "@/lib/ai/obstacle";
import type { Kata } from "@/lib/content/katas";

const kata: Kata = {
  id: "lunch-rush",
  title: "Lunch Rush",
  difficulty: "starter",
  context: "A regional chain of 40 sandwich shops wants online ordering.",
  requirements: ["Customers order online and select a pickup time."],
  constraints: ["The company has a team of four developers."],
};

const obstacle: Obstacle = {
  title: "Two developers leave",
  situation: "Two of the developers leave next month.",
  grounded_in: "a team of four developers",
  design_question: "Which parts can two people still run?",
};

describe("isObstacle", () => {
  it("accepts a complete obstacle", () => {
    expect(isObstacle(obstacle)).toBe(true);
  });

  it.each([
    ["no object", "an obstacle"],
    ["a list", ["a", "b", "c", "d"]],
    ["a missing field", { ...obstacle, design_question: undefined }],
    ["an empty field", { ...obstacle, situation: "   " }],
    ["a title over the limit", { ...obstacle, title: "x".repeat(201) }],
    ["an extra field", { ...obstacle, extra: "text" }],
  ])("rejects %s", (_name, value) => {
    expect(isObstacle(value)).toBe(false);
  });
});

describe("isGroundedInKata", () => {
  it.each([
    ["the exact words", "a team of four developers"],
    ["a different case", "A TEAM OF FOUR DEVELOPERS"],
    ["quote marks and a last period", "“a team of four developers.”"],
    ["extra spaces", "a  team of\nfour developers"],
  ])("accepts %s", (_name, grounded_in) => {
    expect(isGroundedInKata({ ...obstacle, grounded_in }, kata)).toBe(true);
  });

  it.each([
    ["a quote that is not in the kata", "a team of nine developers"],
    ["a quote with fewer than three words", "four developers"],
  ])("rejects %s", (_name, grounded_in) => {
    expect(isGroundedInKata({ ...obstacle, grounded_in }, kata)).toBe(false);
  });
});

describe("parseObstacle", () => {
  it("returns an obstacle that quotes the kata", () => {
    expect(parseObstacle(obstacle, kata)).toEqual(obstacle);
  });

  it("rejects an output that does not match the schema", () => {
    expect(() => parseObstacle({ title: "Only a title" }, kata)).toThrow("valid obstacle");
  });

  it("rejects an obstacle that does not quote the kata", () => {
    const invented = { ...obstacle, grounded_in: "the hospital has three wards" };
    expect(() => parseObstacle(invented, kata)).toThrow("did not tie the obstacle");
  });
});
