"use client";

import "@/lib/three-clock-compat";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import GalaxyStarChainScene from "@/components/galaxy/GalaxyStarChainScene";
import { attachWebGLContextHandlers } from "@/lib/webgl-context";
import PlanetInfoCard from "@/components/galaxy/PlanetInfoCard";
import StarMarkPanel from "@/components/galaxy/StarMarkPanel";
import type { ScreenPoint } from "@/lib/galaxy-lasso";
import {
  GALAXY_TONE_MAPPING,
  readDofPreference,
  writeDofPreference,
} from "@/lib/galaxy-atmosphere-config";
import { loadDiaryEntries, type GalaxyDiaryEntry } from "@/lib/galaxy-diary-storage";
import GalaxyInteractionPanel, {
  type GalaxyInteractionTab,
} from "@/components/galaxy/GalaxyInteractionPanel";
import WishInputModal from "@/components/galaxy/WishInputModal";
import AmbientSoundPlayer from "@/components/AmbientSoundPlayer";
import KbdHelpPanel from "@/components/KbdHelpPanel";
import type { WishMeteorTrail } from "@/components/galaxy/MeteorShower";
import {
  fetchGalaxyWishes,
  wishToDiaryEntry,
  type GalaxyWishTrail,
} from "@/lib/galaxy-wish-api";
import { fetchGalaxyData, mapGalaxyApiToScene } from "@/lib/galaxy-star-chain-api";
import { useGalaxyGraffiti } from "@/hooks/useGalaxyGraffiti";
import type { StarChainLink, StarChainPlanet } from "@/lib/galaxy-star-chain-mock";
import type { GalaxyEquatorialCoords } from "@/lib/galaxy-coordinates";
import { useT } from "@/components/I18nProvider";

const GALAXY_KBD_HELP_KEY = "stellar-galaxy-kbd-help-dismissed";

const DEFAULT_COORDS: GalaxyEquatorialCoords = {
  ra: "14h 32m 15s",
  dec: "+63° 22' 18\"",
};

const MIN_LASSO_POINTS = 3;
const MIN_WISH_DRAG_PX = 48;

function mergeDiaryWithWishes(
  wishes: GalaxyDiaryEntry[],
  messages: GalaxyDiaryEntry[],
): GalaxyDiaryEntry[] {
  const combined = [...wishes, ...messages];
  combined.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
  return combined.slice(0, 20);
}

export default function GalaxyStarChainCanvas() {
  const t = useT();
  const [planets, setPlanets] = useState<StarChainPlanet[]>([]);
  const [links, setLinks] = useState<StarChainLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState<StarChainPlanet | null>(null);
  const [selected, setSelected] = useState<StarChainPlanet | null>(null);
  const [cardOpen, setCardOpen] = useState(false);
  const [tooltipPos, setTooltipPos] = useState<{ x: number; y: number } | null>(null);
  const [starMarks, setStarMarks] = useState<StarChainPlanet[]>([]);
  const [starMarkedIds, setStarMarkedIds] = useState<Set<number>>(() => new Set());
  const [lassoActive, setLassoActive] = useState(false);
  const [lassoDraft, setLassoDraft] = useState<ScreenPoint[]>([]);
  const [lassoPath, setLassoPath] = useState<ScreenPoint[] | null>(null);
  const [canvasSize, setCanvasSize] = useState({ width: 800, height: 600 });
  const [enableDof, setEnableDof] = useState(false);
  const [diaryEntries, setDiaryEntries] = useState<GalaxyDiaryEntry[]>([]);
  const [coords, setCoords] = useState<GalaxyEquatorialCoords>(DEFAULT_COORDS);
  const [graffitiMode, setGraffitiMode] = useState(false);
  const [interactionOpen, setInteractionOpen] = useState(false);
  const [interactionTab, setInteractionTab] = useState<GalaxyInteractionTab>("wish");
  const { trails, connected: graffitiConnected, sendTrail } = useGalaxyGraffiti(true);
  const wishQueueRef = useRef<WishMeteorTrail[]>([]);
  const [wishDragActive, setWishDragActive] = useState(false);
  const [wishDragPath, setWishDragPath] = useState<ScreenPoint[]>([]);
  const [pendingWishScreen, setPendingWishScreen] = useState<{
    start: ScreenPoint;
    end: ScreenPoint;
  } | null>(null);
  const [resolvedWishTrail, setResolvedWishTrail] = useState<GalaxyWishTrail | null>(
    null,
  );
  const [wishModalOpen, setWishModalOpen] = useState(false);
  const [showKbdHelp, setShowKbdHelp] = useState(false);

  useEffect(() => {
    try {
      if (!localStorage.getItem(GALAXY_KBD_HELP_KEY)) setShowKbdHelp(true);
    } catch {
      setShowKbdHelp(true);
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "?" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
        e.preventDefault();
        setShowKbdHelp((v) => !v);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const dismissGalaxyKbdHelp = useCallback(() => {
    setShowKbdHelp(false);
    try {
      localStorage.setItem(GALAXY_KBD_HELP_KEY, "1");
    } catch {
      // ignore
    }
  }, []);

  const handleCoordsUpdate = useCallback((next: GalaxyEquatorialCoords) => {
    setCoords(next);
  }, []);

  const loadGalaxy = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchGalaxyData();
      const mapped = mapGalaxyApiToScene(data);
      setPlanets(mapped.planets);
      setLinks(mapped.links);
    } catch (err) {
      setPlanets([]);
      setLinks([]);
      setError(err instanceof Error ? err.message : t("galaxy.loadFailed"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void loadGalaxy();
  }, [loadGalaxy]);

  useEffect(() => {
    setEnableDof(readDofPreference());
    const messages = loadDiaryEntries().map((entry) => ({
      ...entry,
      kind: entry.kind ?? ("message" as const),
    }));
    void fetchGalaxyWishes(20)
      .then((wishes) => {
        const wishEntries = wishes.map(wishToDiaryEntry);
        setDiaryEntries(mergeDiaryWithWishes(wishEntries, messages));
      })
      .catch(() => {
        setDiaryEntries(messages);
      });
  }, []);

  const toggleDof = useCallback(() => {
    setEnableDof((prev) => {
      const next = !prev;
      writeDofPreference(next);
      return next;
    });
  }, []);

  const handleHover = useCallback(
    (planet: StarChainPlanet | null, screen?: { x: number; y: number }) => {
      if (cardOpen || lassoActive || wishDragActive) return;
      setHovered(planet);
      if (screen) setTooltipPos(screen);
      if (!planet) setTooltipPos(null);
    },
    [cardOpen, lassoActive, wishDragActive],
  );

  const handleSelect = useCallback((planet: StarChainPlanet) => {
    setSelected(planet);
    setCardOpen(true);
    setHovered(null);
    setTooltipPos(null);
  }, []);

  const closeCard = useCallback(() => {
    setCardOpen(false);
    setSelected(null);
  }, []);

  const handleInteraction = useCallback(() => {
    /* CameraRig handles auto-rotate pause timing */
  }, []);

  const localPoint = useCallback((e: ReactPointerEvent): ScreenPoint | null => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return null;
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }, []);

  const handlePointerDown = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (e.button !== 2 || cardOpen) return;
      e.preventDefault();
      const pt = localPoint(e);
      if (!pt) return;
      const rect = containerRef.current!.getBoundingClientRect();
      setCanvasSize({ width: rect.width, height: rect.height });
      setLassoActive(true);
      setLassoDraft([pt]);
      setLassoPath(null);
    },
    [cardOpen, localPoint],
  );

  const handlePointerMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (!lassoActive) return;
      const pt = localPoint(e);
      if (!pt) return;
      setLassoDraft((prev) => {
        const last = prev[prev.length - 1];
        if (last && Math.hypot(pt.x - last.x, pt.y - last.y) < 4) return prev;
        return [...prev, pt];
      });
    },
    [lassoActive, localPoint],
  );

  const finishLasso = useCallback(() => {
    if (lassoDraft.length >= MIN_LASSO_POINTS) {
      setLassoPath([...lassoDraft, lassoDraft[0]]);
    }
    setLassoActive(false);
    setLassoDraft([]);
  }, [lassoDraft]);

  const handlePointerUp = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (e.button !== 2 || !lassoActive) return;
      finishLasso();
    },
    [lassoActive, finishLasso],
  );

  const handleLassoResolved = useCallback((picked: StarChainPlanet[]) => {
    if (picked.length === 0) {
      setLassoPath(null);
      return;
    }
    setStarMarks((prev) => {
      const map = new Map(prev.map((p) => [p.id, p]));
      picked.forEach((p) => map.set(p.id, p));
      const next = [...map.values()];
      setStarMarkedIds(new Set(next.map((p) => p.id)));
      return next;
    });
    setLassoPath(null);
  }, []);

  const removeMark = useCallback((id: number) => {
    setStarMarks((prev) => {
      const next = prev.filter((p) => p.id !== id);
      setStarMarkedIds(new Set(next.map((p) => p.id)));
      return next;
    });
  }, []);

  const clearMarks = useCallback(() => {
    setStarMarks([]);
    setStarMarkedIds(new Set());
  }, []);

  const handleWishTrailResolved = useCallback((trail: GalaxyWishTrail) => {
    setResolvedWishTrail(trail);
  }, []);

  const finishWishDrag = useCallback(() => {
    if (wishDragPath.length >= 2) {
      const start = wishDragPath[0];
      const end = wishDragPath[wishDragPath.length - 1];
      const dist = Math.hypot(end.x - start.x, end.y - start.y);
      if (dist >= MIN_WISH_DRAG_PX) {
        setPendingWishScreen({ start, end });
        setWishModalOpen(true);
      }
    }
    setWishDragActive(false);
    setWishDragPath([]);
  }, [wishDragPath]);

  const handleWishStarPointerDown = useCallback(
    (e: ReactPointerEvent<HTMLButtonElement>) => {
      if (cardOpen || lassoActive || graffitiMode) return;
      e.preventDefault();
      e.stopPropagation();
      const pt = localPoint(e);
      if (!pt) return;
      const rect = containerRef.current!.getBoundingClientRect();
      setCanvasSize({ width: rect.width, height: rect.height });
      setWishDragActive(true);
      setWishDragPath([pt]);
      containerRef.current?.setPointerCapture(e.pointerId);
    },
    [cardOpen, lassoActive, graffitiMode, localPoint],
  );

  const handleWishPointerMove = useCallback(
    (e: ReactPointerEvent) => {
      if (!wishDragActive) return;
      const pt = localPoint(e);
      if (!pt) return;
      setWishDragPath((prev) => {
        const last = prev[prev.length - 1];
        if (last && Math.hypot(pt.x - last.x, pt.y - last.y) < 3) return prev;
        return [...prev, pt];
      });
    },
    [wishDragActive, localPoint],
  );

  const handleWishPointerUp = useCallback(
    (e: ReactPointerEvent) => {
      if (!wishDragActive) return;
      containerRef.current?.releasePointerCapture(e.pointerId);
      finishWishDrag();
    },
    [wishDragActive, finishWishDrag],
  );

  const handleWishCreated = useCallback((entry: GalaxyDiaryEntry) => {
    setDiaryEntries((prev) => mergeDiaryWithWishes([entry], prev));
    setPendingWishScreen(null);
    setResolvedWishTrail(null);
  }, []);

  const handleWishModalClose = useCallback(() => {
    setWishModalOpen(false);
    setPendingWishScreen(null);
    setResolvedWishTrail(null);
  }, []);

  const wishSvgPath =
    wishDragPath.length > 1
      ? wishDragPath.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ")
      : "";

  const lassoSvgPath =
    lassoDraft.length > 1
      ? lassoDraft.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ")
      : "";

  return (
    <div
      ref={containerRef}
      className="relative h-[min(78vh,720px)] w-full overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[color-mix(in_srgb,var(--color-bg)_40%,transparent)] shadow-2xl backdrop-blur-sm"
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={handlePointerDown}
      onPointerMove={(e) => {
        handlePointerMove(e);
        handleWishPointerMove(e);
      }}
      onPointerUp={(e) => {
        handlePointerUp(e);
        handleWishPointerUp(e);
      }}
      onPointerLeave={() => {
        if (lassoActive) finishLasso();
        if (wishDragActive) finishWishDrag();
      }}
    >
      {loading && (
        <div className="absolute inset-0 z-40 flex flex-col items-center justify-center gap-3 bg-app-overlay backdrop-blur-sm">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-violet-400/30 border-t-violet-300" />
          <p className="text-sm text-fg-muted">{t("galaxy.loading")}</p>
        </div>
      )}

      {error && !loading && (
        <div className="absolute inset-0 z-40 flex flex-col items-center justify-center gap-4 bg-[color-mix(in_srgb,var(--color-bg)_85%,transparent)] p-6 text-center backdrop-blur-sm">
          <p className="text-sm text-danger/90">{error}</p>
          <button
            type="button"
            onClick={() => void loadGalaxy()}
            className="rounded-lg border border-violet-400/30 bg-violet-950/60 px-4 py-2 text-sm text-accent transition hover:bg-violet-900/70"
          >
            {t("galaxy.retry")}
          </button>
        </div>
      )}

      {!loading && !error && planets.length === 0 && (
        <div className="absolute inset-0 z-40 flex flex-col items-center justify-center gap-2 bg-[color-mix(in_srgb,var(--color-bg)_75%,transparent)] p-6 text-center backdrop-blur-sm">
          <p className="text-sm text-fg-muted">{t("galaxy.emptyTitle")}</p>
          <p className="text-xs text-fg-subtle">{t("galaxy.emptyDesc")}</p>
        </div>
      )}

      {!loading && planets.length > 0 && (
        <Canvas
          camera={{ position: [0, 0, 28], fov: 52, near: 0.1, far: 1200 }}
          dpr={[0.75, 2]}
          gl={{
            antialias: true,
            alpha: true,
            powerPreference: "high-performance",
            toneMapping: GALAXY_TONE_MAPPING.mode,
            toneMappingExposure: GALAXY_TONE_MAPPING.exposure,
          }}
          onCreated={({ gl, scene, invalidate }) => {
            gl.outputColorSpace = THREE.SRGBColorSpace;
            gl.setClearColor(0x030014, 1);
            scene.background = new THREE.Color(0x030014);
            attachWebGLContextHandlers(gl.domElement, invalidate);
          }}
          frameloop="always"
        >
          <GalaxyStarChainScene
            planets={planets}
            links={links}
            hovered={cardOpen || lassoActive || wishDragActive ? null : hovered}
            selected={selected}
            cardOpen={cardOpen}
            onHover={handleHover}
            onSelect={handleSelect}
            onInteraction={handleInteraction}
            starMarkedIds={starMarkedIds}
            lassoPath={lassoPath}
            lassoActive={lassoActive}
            canvasSize={canvasSize}
            onLassoResolved={handleLassoResolved}
            enableDof={enableDof}
            diaryEntries={diaryEntries}
            onCoordsUpdate={handleCoordsUpdate}
            graffitiTrails={trails}
            graffitiDrawActive={
              graffitiMode && !cardOpen && !lassoActive && !wishDragActive
            }
            onGraffitiStroke={sendTrail}
            wishDragActive={wishDragActive}
            pendingWishScreen={pendingWishScreen}
            wishQueueRef={wishQueueRef}
            onWishTrailResolved={handleWishTrailResolved}
          />
        </Canvas>
      )}

      {wishDragActive && wishSvgPath && (
        <svg className="pointer-events-none absolute inset-0 z-25 h-full w-full">
          <defs>
            <linearGradient id="wish-trail-grad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="rgba(251,191,36,0.15)" />
              <stop offset="100%" stopColor="rgba(244,114,182,0.85)" />
            </linearGradient>
          </defs>
          <path
            d={wishSvgPath}
            fill="none"
            stroke="url(#wish-trail-grad)"
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}

      {lassoActive && lassoSvgPath && (
        <svg className="pointer-events-none absolute inset-0 z-20 h-full w-full">
          <path
            d={lassoSvgPath}
            fill="rgba(167,139,250,0.08)"
            stroke="rgba(196,181,253,0.55)"
            strokeWidth={1.5}
            strokeDasharray="6 4"
          />
        </svg>
      )}

      {!cardOpen && hovered && tooltipPos && !lassoActive && !wishDragActive && (
        <div
          className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-full rounded-lg border px-3 py-1.5 text-sm text-fg shadow-lg backdrop-blur-md panel-surface"
          style={{ left: tooltipPos.x, top: tooltipPos.y - 12 }}
        >
          <span className="text-accent">✦</span> {hovered.nickname}
        </div>
      )}

      {cardOpen && selected && <PlanetInfoCard planet={selected} onClose={closeCard} />}

      <StarMarkPanel marks={starMarks} onRemove={removeMark} onClear={clearMarks} />

      <GalaxyInteractionPanel
        open={interactionOpen}
        tab={interactionTab}
        onOpenChange={setInteractionOpen}
        onTabChange={setInteractionTab}
        graffitiMode={graffitiMode}
        graffitiConnected={graffitiConnected}
        onToggleGraffiti={() => setGraffitiMode((v) => !v)}
        wishDragActive={wishDragActive}
        onWishPointerDown={handleWishStarPointerDown}
        disabled={cardOpen || lassoActive || loading}
        onEntriesChange={setDiaryEntries}
      />

      <WishInputModal
        open={wishModalOpen}
        trail={resolvedWishTrail}
        onClose={handleWishModalClose}
        onWishCreated={handleWishCreated}
      />

      <button
        type="button"
        onClick={toggleDof}
        className={`absolute bottom-3 right-3 z-30 rounded-lg px-3 py-1.5 text-xs backdrop-blur-sm transition safe-bottom ${
          enableDof
            ? "border border-violet-400/40 bg-violet-950/70 text-accent"
            : "border border-white/10 bg-black/40 text-fg-muted hover:text-fg-muted"
        }`}
        title={t("galaxy.dofTitle")}
      >
        {enableDof ? t("galaxy.dofOn") : t("galaxy.dofOff")}
      </button>

      {showKbdHelp && !cardOpen && (
        <KbdHelpPanel
          className="absolute bottom-16 left-4 right-4 z-30 mx-auto max-w-sm sm:bottom-4 sm:left-auto sm:right-4 sm:mx-0 safe-bottom"
          items={[
            { keys: ["拖拽"], label: t("galaxy.kbdDrag") },
            { keys: ["滚轮"], label: t("galaxy.kbdWheel") },
            { keys: ["右键"], label: t("galaxy.kbdLasso") },
            { keys: ["?"], label: t("galaxy.kbdHelp") },
          ]}
          onDismiss={dismissGalaxyKbdHelp}
        />
      )}

      <div className="pointer-events-none absolute bottom-3 left-3 z-30 rounded-lg bg-[color-mix(in_srgb,var(--color-bg)_60%,transparent)] px-3 py-1.5 text-xs text-fg-muted backdrop-blur-sm safe-bottom">
        {t("galaxy.controlsHint")}
        {graffitiMode && (
          <span className="ml-1 text-warm/80">{t("galaxy.graffitiShiftShort")}</span>
        )}
        {!loading && !error && planets.length > 0 && (
          <span className="ml-2 text-fg-subtle">
            · {planets.length} {t("galaxy.statsPlanets")} · {links.length}{" "}
            {t("galaxy.statsLinks")}
          </span>
        )}
      </div>

      <div className="panel-surface pointer-events-none absolute right-3 top-3 z-30 rounded-lg px-3 py-2 font-mono text-[10px] leading-relaxed text-accent/90 backdrop-blur-sm">
        <div className="text-[9px] uppercase tracking-wider text-fg-subtle">
          {t("galaxy.coordsLabel")}
        </div>
        <div>RA: {coords.ra}</div>
        <div>Dec: {coords.dec}</div>
      </div>

      <div className="absolute left-3 top-3 z-30">
        <AmbientSoundPlayer compact />
      </div>
    </div>
  );
}
