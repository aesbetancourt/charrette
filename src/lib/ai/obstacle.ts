import type { Kata } from "@/lib/content/katas";

// This file runs in the browser too, for the saved draft. Keep server code and zod out of it.

/** A new event in a kata that the model writes from the kata text. The review grades it. */
export type Obstacle = {
  // A short name for the event.
  title: string;
  // What changed, as a new fact about the kata.
  situation: string;
  // The exact words of the kata that make this event fit the kata.
  grounded_in: string;
  // The question that the design must now answer.
  design_question: string;
};

/** The longest title of an obstacle, in characters. */
export const MAX_OBSTACLE_TITLE = 200;
/** The most obstacle titles that one request can ask the model to avoid. */
export const MAX_AVOIDED_OBSTACLES = 20;
const MAX_OBSTACLE_TEXT = 2_000;
// A shorter quote can match almost any kata, so it does not prove a fit.
const MIN_QUOTE_WORDS = 3;

/** The JSON Schema of an obstacle. The output of the model must match it, with each provider. */
export const obstacleSchema = {
  type: "object",
  additionalProperties: false,
  required: ["title", "situation", "grounded_in", "design_question"],
  properties: {
    title: { type: "string" },
    situation: { type: "string" },
    grounded_in: { type: "string" },
    design_question: { type: "string" },
  },
};

const isField = (text: unknown, limit: number): boolean =>
  typeof text === "string" && text.trim().length > 0 && text.length <= limit;

/**
 * Check that a value is a complete obstacle with no extra fields.
 * @param value A value from the model, from a request, or from a saved draft.
 * @returns True when the value has each field, with text inside the limits.
 * @example
 * const obstacle = isObstacle(saved.obstacle) ? saved.obstacle : undefined;
 */
export function isObstacle(value: unknown): value is Obstacle {
  if (!value || typeof value !== "object") return false;
  if (Object.keys(value).length !== obstacleSchema.required.length) return false;
  const { title, situation, grounded_in, design_question } = value as Record<string, unknown>;
  return (
    isField(title, MAX_OBSTACLE_TITLE) &&
    isField(situation, MAX_OBSTACLE_TEXT) &&
    isField(grounded_in, MAX_OBSTACLE_TEXT) &&
    isField(design_question, MAX_OBSTACLE_TEXT)
  );
}

// Models change quote marks, case, spaces, and the last period. These do not change the quote.
function normalizeQuote(text: string): string {
  return text
    .toLowerCase()
    .replace(/[“”"‘’']/g, "")
    .replace(/\s+/g, " ")
    .replace(/^[\s.,;:!?…-]+|[\s.,;:!?…-]+$/g, "");
}

function kataText(kata: Kata): string {
  return [
    kata.title,
    kata.context,
    ...(kata.details ?? []),
    kata.users ?? "",
    ...kata.requirements,
    ...kata.constraints,
  ].join("\n");
}

/**
 * Check that the quote of an obstacle is in the text of the kata.
 * @param obstacle The obstacle from the model.
 * @param kata The kata that the obstacle must fit.
 * @returns True when the quote has at least three words and the kata contains it.
 * @example
 * isGroundedInKata(obstacle, kata); // false for a quote that the model made up
 */
export function isGroundedInKata(obstacle: Obstacle, kata: Kata): boolean {
  const quote = normalizeQuote(obstacle.grounded_in);
  if (quote.split(" ").length < MIN_QUOTE_WORDS) return false;
  return normalizeQuote(kataText(kata)).includes(quote);
}

/**
 * Check the output of the model. A provider can return JSON that does not match the schema.
 * @param output The structured output of the model.
 * @param kata The kata that the obstacle must fit.
 * @returns The obstacle, with the correct types.
 * @throws When the output is not an obstacle, or its quote is not in the kata.
 * @example
 * const obstacle = parseObstacle(output, kata);
 */
export function parseObstacle(output: unknown, kata: Kata): Obstacle {
  if (!isObstacle(output)) {
    throw new Error(
      "The model did not return a valid obstacle. Spin again, or select a different model.",
    );
  }
  if (!isGroundedInKata(output, kata)) {
    throw new Error("The model did not tie the obstacle to this kata. Spin again.");
  }
  return output;
}
