"use client";

import { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import type { GravityPairResult, OrbitCrossingResult } from "@/lib/galaxy-compute-pure";
import {
  computeGravityPairsPure,
  computeOrbitCrossingsPure,
  crossingPlanetIdsPure,
  serializePlanets,
} from "@/lib/galaxy-compute-pure";
import type { StarChainPlanet } from "@/lib/galaxy-star-chain-mock";

export interface GalaxyComputeResult {
  gravityPairs: GravityPairResult[];
  orbitCrossings: OrbitCrossingResult[];
  collisionIds: Set<number>;
  ready: boolean;
}

export function toVector3Crossings(crossings: OrbitCrossingResult[]) {
  return crossings.map((c) => ({
    planetA: c.planetA,
    planetB: c.planetB,
    point: new THREE.Vector3(c.point.x, c.point.y, c.point.z),
  }));
}

function computeSync(
  planets: StarChainPlanet[],
  ringIds: Set<number>,
): Omit<GalaxyComputeResult, "ready"> {
  const snapshots = serializePlanets(planets, ringIds);
  const gravityPairs = computeGravityPairsPure(snapshots, 8, 5);
  const orbitCrossings = computeOrbitCrossingsPure(snapshots);
  return {
    gravityPairs,
    orbitCrossings,
    collisionIds: new Set(crossingPlanetIdsPure(orbitCrossings)),
  };
}

export function useGalaxyComputeWorker(
  planets: StarChainPlanet[],
  ringIds: Set<number>,
): GalaxyComputeResult {
  const ringKey = useMemo(() => [...ringIds].sort((a, b) => a - b).join(","), [ringIds]);
  const [result, setResult] = useState<GalaxyComputeResult>(() => ({
    ...computeSync(planets, ringIds),
    ready: false,
  }));

  useEffect(() => {
    let cancelled = false;
    const snapshots = serializePlanets(planets, ringIds);

    if (typeof Worker === "undefined") {
      setResult({ ...computeSync(planets, ringIds), ready: true });
      return;
    }

    const worker = new Worker(
      new URL("../workers/galaxy-compute.worker.ts", import.meta.url),
    );

    worker.onmessage = (event: MessageEvent) => {
      if (cancelled) return;
      const { gravityPairs, orbitCrossings, collisionIds } = event.data;
      setResult({
        gravityPairs,
        orbitCrossings,
        collisionIds: new Set(collisionIds),
        ready: true,
      });
    };

    worker.onerror = () => {
      if (cancelled) return;
      setResult({ ...computeSync(planets, ringIds), ready: true });
    };

    worker.postMessage({ planets: snapshots, ringIds: [...ringIds] });

    return () => {
      cancelled = true;
      worker.terminate();
    };
  }, [planets, ringKey]);

  return result;
}
