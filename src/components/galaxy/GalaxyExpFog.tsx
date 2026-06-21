"use client";

import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { GALAXY_FOG } from "@/lib/galaxy-atmosphere-config";

/** Exponential fog — distant planets fade into nebula. */
export default function GalaxyExpFog() {
  const { scene } = useThree();

  useEffect(() => {
    const prevFog = scene.fog;
    const prevBg = scene.background;
    scene.fog = new THREE.FogExp2(GALAXY_FOG.color, GALAXY_FOG.density);
    scene.background = new THREE.Color(0x030014);
    return () => {
      scene.fog = prevFog;
      scene.background = prevBg;
    };
  }, [scene]);

  return null;
}
