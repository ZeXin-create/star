"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import {
  auroraAccentFromDominant,
  extractDominantColor,
  type RgbTriplet,
} from "@/lib/dominant-color";
import { createAuroraFrameMaterial } from "@/lib/aurora-frame-shader";

interface AuroraFrameProps {
  imageUrl: string;
  className?: string;
}

const DEFAULT_COLOR: RgbTriplet = [0.45, 0.35, 0.85];

export default function AuroraFrame({ imageUrl, className = "" }: AuroraFrameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [dominant, setDominant] = useState<RgbTriplet>(DEFAULT_COLOR);

  useEffect(() => {
    let cancelled = false;
    extractDominantColor(imageUrl)
      .then((c) => {
        if (!cancelled) setDominant(c);
      })
      .catch(() => {
        if (!cancelled) setDominant(DEFAULT_COLOR);
      });
    return () => {
      cancelled = true;
    };
  }, [imageUrl]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: "low-power",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
    camera.position.z = 1;

    const colorA = new THREE.Color(...dominant);
    const accent = auroraAccentFromDominant(dominant);
    const colorB = new THREE.Color(...accent);
    const material = createAuroraFrameMaterial(colorA, colorB, 1);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
    scene.add(mesh);

    let raf = 0;
    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const w = parent.clientWidth;
      const h = parent.clientHeight;
      renderer.setSize(w, h, false);
      material.uniforms.uAspect.value = w / Math.max(h, 1);
    };

    const animate = (t: number) => {
      raf = requestAnimationFrame(animate);
      material.uniforms.uTime.value = t * 0.001;
      renderer.render(scene, camera);
    };

    resize();
    raf = requestAnimationFrame(animate);
    const ro = new ResizeObserver(resize);
    ro.observe(canvas.parentElement!);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      mesh.geometry.dispose();
      material.dispose();
      renderer.dispose();
    };
  }, [dominant]);

  return (
    <canvas
      ref={canvasRef}
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
      aria-hidden
    />
  );
}
