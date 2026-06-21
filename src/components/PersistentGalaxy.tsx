"use client";

import { usePathname } from "next/navigation";
import GalaxyBackground from "@/components/GalaxyBackground";

const GALAXY_ROUTES = new Set([
  "/auth/login",
  "/auth/register",
  "/dashboard",
  "/diary",
  "/time-capsule",
]);

export default function PersistentGalaxy() {
  const pathname = usePathname();
  const show = GALAXY_ROUTES.has(pathname);

  if (!show) return null;

  return <GalaxyBackground key="persistent-galaxy" />;
}
