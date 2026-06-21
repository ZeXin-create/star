"use client";

import { useEffect, useRef, useState } from "react";
import StarWarpBackground from "@/components/visual/StarWarpBackground";
import { getGraphicsSettings } from "@/lib/device";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { ROUTE_CHANGE_EVENT } from "@/components/RouteStarTransition";

interface GalaxyBackgroundProps {
  className?: string;
  variant?: "default" | "dimmed";
}

const BASE_SPEED = 2;
const BURST_MULTIPLIER = 18;
const BURST_MS = 900;

export default function GalaxyBackground({
  className = "",
  variant = "default",
}: GalaxyBackgroundProps) {
  const parallaxRef = useRef<HTMLDivElement>(null);
  const [speedMultiplier, setSpeedMultiplier] = useState(1);
  const targetRef = useRef({ x: 0, y: 0 });
  const currentRef = useRef({ x: 0, y: 0 });
  const rafRef = useRef(0);

  const dimmed = variant === "dimmed";
  const reducedMotion = useReducedMotion();
  const starCount = reducedMotion ? 200 : dimmed ? 400 : 800;
  const trailOpacity = reducedMotion ? 0 : dimmed ? 0.08 : 0.15;

  useEffect(() => {
    if (reducedMotion) return;
    let burstTimer = 0;
    const onRouteChange = () => {
      setSpeedMultiplier(BURST_MULTIPLIER);
      window.clearTimeout(burstTimer);
      burstTimer = window.setTimeout(() => setSpeedMultiplier(1), BURST_MS);
    };
    window.addEventListener(ROUTE_CHANGE_EVENT, onRouteChange);
    return () => {
      window.removeEventListener(ROUTE_CHANGE_EVENT, onRouteChange);
      window.clearTimeout(burstTimer);
    };
  }, [reducedMotion]);

  useEffect(() => {
    const gfx = getGraphicsSettings();
    if (!gfx.enableMouseParallax || reducedMotion) return;

    const onMouseMove = (e: MouseEvent) => {
      targetRef.current = {
        x: (e.clientX / window.innerWidth - 0.5) * 2,
        y: (e.clientY / window.innerHeight - 0.5) * 2,
      };
    };

    const animateParallax = () => {
      rafRef.current = requestAnimationFrame(animateParallax);
      const el = parallaxRef.current;
      if (!el) return;

      const cur = currentRef.current;
      const tgt = targetRef.current;
      cur.x += (tgt.x - cur.x) * 0.02;
      cur.y += (tgt.y - cur.y) * 0.02;

      el.style.transform = `translate(${cur.x * 12}px, ${cur.y * -8}px)`;
    };

    window.addEventListener("mousemove", onMouseMove);
    rafRef.current = requestAnimationFrame(animateParallax);

    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      cancelAnimationFrame(rafRef.current);
    };
  }, [reducedMotion]);

  if (reducedMotion) {
    return (
      <div
        className={`galaxy-static-fallback persistent-galaxy-layer pointer-events-none fixed inset-0 -z-10 ${className}`}
        aria-hidden
      >
        <div
          className="absolute inset-0 bg-cover bg-center opacity-[0.35]"
          style={{ backgroundImage: "url(/textures/milkyway_panorama.jpg)" }}
        />
        {dimmed && <div className="absolute inset-0 bg-black/40" />}
      </div>
    );
  }

  return (
    <div
      ref={parallaxRef}
      className={`galaxy-canvas-animated persistent-galaxy-layer galaxy-scroll-parallax pointer-events-none fixed inset-0 -z-10 ${className}`}
      aria-hidden
    >
      <StarWarpBackground
        speed={BASE_SPEED * speedMultiplier}
        starCount={starCount}
        trailOpacity={trailOpacity}
        className="!absolute !inset-0 !z-0"
      />
    </div>
  );
}
