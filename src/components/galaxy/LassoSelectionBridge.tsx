"use client";

import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import { planetsInLasso, type ScreenPoint } from "@/lib/galaxy-lasso";
import type { StarChainPlanet } from "@/lib/galaxy-star-chain-mock";

interface LassoSelectionBridgeProps {
  planets: StarChainPlanet[];
  lassoPath: ScreenPoint[] | null;
  canvasSize: { width: number; height: number };
  onResolved: (planets: StarChainPlanet[]) => void;
}

/** Projects planets to screen when lasso completes. */
export default function LassoSelectionBridge({
  planets,
  lassoPath,
  canvasSize,
  onResolved,
}: LassoSelectionBridgeProps) {
  const { camera } = useThree();

  useEffect(() => {
    if (!lassoPath || lassoPath.length < 3) return;
    const selected = planetsInLasso(
      planets,
      lassoPath,
      camera,
      canvasSize.width,
      canvasSize.height,
    );
    onResolved(selected);
  }, [lassoPath, planets, camera, canvasSize, onResolved]);

  return null;
}
