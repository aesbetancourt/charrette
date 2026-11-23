"use client";

import { uniq } from "es-toolkit";
import { RotateCw, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import CartWheel from "@/components/CartWheel";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { MAX_AVOIDED_OBSTACLES, type Obstacle } from "@/lib/ai/obstacle";
import { drawObstacle } from "@/lib/browser/api";
import { cn } from "@/lib/utils";

type ObstacleWheelProps = {
  kataId: string;
  // The obstacle of this draft, if it has one.
  obstacle: Obstacle | undefined;
  // True while the review runs. The obstacle must not change then.
  isLocked: boolean;
  // True while the model writes an obstacle.
  isSpinning: boolean;
  // Tells if the person has a first design. The wheel needs one.
  hasDesign: () => boolean;
  onObstacleChange: (obstacle: Obstacle | undefined) => void;
  onSpinningChange: (isSpinning: boolean) => void;
};

/**
 * The wheel of obstacles. It asks the model for a new event that fits this kata, and shows it.
 * @returns The spin button, and the obstacle when there is one.
 */
export default function ObstacleWheel({
  kataId,
  obstacle,
  isLocked,
  isSpinning,
  hasDesign,
  onObstacleChange,
  onSpinningChange,
}: ObstacleWheelProps) {
  const [error, setError] = useState("");
  // Only the newest spin can change the page. "Start again" can close this part during a spin.
  const latestSpin = useRef(0);
  const drawnTitles = useRef<string[]>([]);
  useEffect(
    () => () => {
      latestSpin.current += 1;
    },
    [],
  );

  async function spin() {
    if (!hasDesign()) {
      setError("Draw your first design on the Diagram tab before you spin.");
      return;
    }
    latestSpin.current += 1;
    const spinId = latestSpin.current;
    setError("");
    onSpinningChange(true);
    try {
      const currentTitles = obstacle ? [obstacle.title] : [];
      const avoid = uniq([...drawnTitles.current, ...currentTitles]).slice(-MAX_AVOIDED_OBSTACLES);
      const { obstacle: drawn } = await drawObstacle(kataId, avoid);
      if (spinId !== latestSpin.current) return;
      drawnTitles.current = [...avoid, drawn.title];
      onObstacleChange(drawn);
    } catch (caught) {
      if (spinId === latestSpin.current) {
        setError((caught as Error).message || "The wheel failed. Spin again.");
      }
    } finally {
      if (spinId === latestSpin.current) onSpinningChange(false);
    }
  }

  const spinLabel = obstacle ? "Spin again" : "Spin the wheel";
  return (
    <div className="space-y-2">
      {obstacle && (
        <div className="space-y-2 rounded-base border border-primary bg-background p-3">
          <h3 className="font-medium">{obstacle.title}</h3>
          <p>{obstacle.situation}</p>
          <p className="text-muted-foreground">
            <span className="font-medium text-foreground">From the kata:</span> “
            {obstacle.grounded_in}”
          </p>
          <p>
            <span className="font-medium">Answer in your design:</span> {obstacle.design_question}
          </p>
        </div>
      )}
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="neutral"
          size="sm"
          disabled={isLocked || isSpinning}
          onClick={spin}
        >
          {obstacle && !isSpinning ? (
            <RotateCw />
          ) : (
            <CartWheel className={cn("size-4", isSpinning && "motion-safe:animate-spin")} />
          )}
          {isSpinning ? "The wheel is spinning" : spinLabel}
        </Button>
        {obstacle && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={isLocked || isSpinning}
            onClick={() => onObstacleChange(undefined)}
          >
            <X /> Remove
          </Button>
        )}
      </div>
    </div>
  );
}
