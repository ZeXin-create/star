import type { Metadata } from "next";
import GalaxyPageClient from "./GalaxyPageClient";

export const metadata: Metadata = {
  title: "银河星链 | 星忆录",
  description: "在三维星图中探索恋人行星与星链连接",
};

export default function GalaxyPage() {
  return <GalaxyPageClient />;
}
