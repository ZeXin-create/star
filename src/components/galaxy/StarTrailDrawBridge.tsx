"use client";

import { useEffect, useRef } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { GraffitiPoint3 } from "@/hooks/useGalaxyGraffiti";

interface StarTrailDrawBridgeProps {
  active: boolean;
  onStrokeComplete: (points: GraffitiPoint3[]) => void;
}

/** Captures pointer strokes and projects them onto a plane in world space. */
export default function StarTrailDrawBridge({
  active,
  onStrokeComplete,
}: StarTrailDrawBridgeProps) {
  const { camera, gl, size } = useThree();
  const draftRef = useRef<GraffitiPoint3[]>([]);
  const drawingRef = useRef(false);
  const plane = useRef(new THREE.Plane(new THREE.Vector3(0, 0, 1), 0));
  const raycaster = useRef(new THREE.Raycaster());
  const target = useRef(new THREE.Vector3());

  useEffect(() => {
    const dom = gl.domElement;

    const project = (clientX: number, clientY: number): GraffitiPoint3 | null => {
      const x = (clientX / size.width) * 2 - 1;
      const y = -(clientY / size.height) * 2 + 1;
      raycaster.current.setFromCamera(new THREE.Vector2(x, y), camera);
      if (!raycaster.current.ray.intersectPlane(plane.current, target.current))
        return null;
      return { x: target.current.x, y: target.current.y, z: target.current.z };
    };

    const onDown = (e: PointerEvent) => {
      if (!active || e.button !== 0 || e.shiftKey === false) return;
      e.preventDefault();
      drawingRef.current = true;
      draftRef.current = [];
      const pt = project(e.clientX, e.clientY);
      if (pt) draftRef.current.push(pt);
    };

    const onMove = (e: PointerEvent) => {
      if (!drawingRef.current) return;
      const pt = project(e.clientX, e.clientY);
      if (!pt) return;
      const last = draftRef.current[draftRef.current.length - 1];
      if (last && Math.hypot(pt.x - last.x, pt.y - last.y, pt.z - last.z) < 0.15) return;
      draftRef.current.push(pt);
    };

    const onUp = () => {
      if (!drawingRef.current) return;
      drawingRef.current = false;
      if (draftRef.current.length >= 2) {
        onStrokeComplete([...draftRef.current]);
      }
      draftRef.current = [];
    };

    dom.addEventListener("pointerdown", onDown);
    dom.addEventListener("pointermove", onMove);
    dom.addEventListener("pointerup", onUp);
    dom.addEventListener("pointerleave", onUp);

    return () => {
      dom.removeEventListener("pointerdown", onDown);
      dom.removeEventListener("pointermove", onMove);
      dom.removeEventListener("pointerup", onUp);
      dom.removeEventListener("pointerleave", onUp);
    };
  }, [active, camera, gl.domElement, onStrokeComplete, size.height, size.width]);

  return null;
}
