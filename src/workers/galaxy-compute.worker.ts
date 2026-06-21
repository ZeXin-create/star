import {
  computeGravityPairsPure,
  computeOrbitCrossingsPure,
  crossingPlanetIdsPure,
  type GravityPairResult,
  type OrbitCrossingResult,
  type PlanetSnapshot,
} from "@/lib/galaxy-compute-pure";

export type GalaxyComputeWorkerRequest = {
  planets: PlanetSnapshot[];
  ringIds: number[];
};

export type GalaxyComputeWorkerResponse = {
  gravityPairs: GravityPairResult[];
  orbitCrossings: OrbitCrossingResult[];
  collisionIds: number[];
};

self.onmessage = (event: MessageEvent<GalaxyComputeWorkerRequest>) => {
  const { planets } = event.data;
  const gravityPairs = computeGravityPairsPure(planets, 8, 5);
  const orbitCrossings = computeOrbitCrossingsPure(planets);
  const collisionIds = crossingPlanetIdsPure(orbitCrossings);

  const response: GalaxyComputeWorkerResponse = {
    gravityPairs,
    orbitCrossings,
    collisionIds,
  };
  self.postMessage(response);
};

export {};
