import { uniq } from "es-toolkit";
import { MAX_AVOIDED_OBSTACLES, obstacleSchema, parseObstacle } from "@/lib/ai/obstacle";
import { runModel } from "@/lib/ai/model";
import { HTTP } from "@/lib/http-status";
import { obstacleRequest, readBody } from "@/lib/requests";
import { listAttempts } from "@/lib/store/attempts";
import { findKata } from "@/lib/store/library";
import { buildObstaclePrompt, obstacleSystemPrompt } from "@/prompts/obstacle";

// The titles from this session come first, then the titles of the reviewed attempts, newest first.
async function titlesToAvoid(kataId: string, sessionTitles: string[]): Promise<string[]> {
  const attempts = await listAttempts();
  const pastTitles = attempts
    .filter((attempt) => attempt.kataId === kataId)
    .flatMap((attempt) => (attempt.obstacle ? [attempt.obstacle.title] : []));
  return uniq([...sessionTitles, ...pastTitles]).slice(0, MAX_AVOIDED_OBSTACLES);
}

/**
 * Write a new obstacle that fits one kata, with the AI model.
 * @param request The request. Its body has the kata ID and the obstacle titles to avoid.
 * @returns The `obstacle`. 400 when the body is not valid, 404 when the kata is not known, 502
 * when the model fails or its obstacle does not quote the kata.
 */
export async function POST(request: Request) {
  const body = await readBody(request, obstacleRequest);
  if (body instanceof Response) return body;
  const kata = await findKata(body.kataId);
  if (!kata) {
    return Response.json({ error: "Unknown kata." }, { status: HTTP.notFound });
  }

  try {
    const avoidedTitles = await titlesToAvoid(kata.id, body.avoid);
    const { output } = await runModel({
      prompt: buildObstaclePrompt(kata, avoidedTitles),
      systemPrompt: obstacleSystemPrompt,
      schema: obstacleSchema,
    });
    return Response.json({ obstacle: parseObstacle(output, kata) });
  } catch (error) {
    return Response.json({ error: (error as Error).message }, { status: HTTP.badGateway });
  }
}
