import * as THREE from "three";
import {
  buildPlanetDecorations,
  type StarChainLink,
  type StarChainPlanet,
} from "@/lib/galaxy-star-chain-mock";

import { apiUrl } from "@/lib/api";

export interface GalaxyApiCoordinates {
  x: number;
  y: number;
  z: number;
}

export interface GalaxyApiPlanet {
  id: string;
  name: string;
  star_sentence: string;
  activity_level: number;
  coordinates: GalaxyApiCoordinates;
  color: string;
  last_active_at: string;
  partner_id?: string | null;
  shared_album_count?: number;
  share_id?: string | null;
  entity_type?: string;
  mosaic_enabled?: boolean;
  mosaic_fill_ratio?: number;
  mosaic_image_url?: string | null;
}

export interface GalaxyApiLink {
  source: string;
  target: string;
}

export interface GalaxyApiResponse {
  planets: GalaxyApiPlanet[];
  links: GalaxyApiLink[];
}

export async function fetchGalaxyData(): Promise<GalaxyApiResponse> {
  const res = await fetch(apiUrl("/api/galaxy"), {
    method: "GET",
    headers: { Accept: "application/json" },
  });
  if (!res.ok) {
    throw new Error(`银河数据加载失败（${res.status}）`);
  }
  return res.json() as Promise<GalaxyApiResponse>;
}

export function mapGalaxyApiToScene(data: GalaxyApiResponse): {
  planets: StarChainPlanet[];
  links: StarChainLink[];
} {
  const idToIndex = new Map<string, number>();

  const planets: StarChainPlanet[] = data.planets.map((planet, index) => {
    idToIndex.set(planet.id, index);
    const decorations = buildPlanetDecorations(index);

    return {
      id: index,
      entityId: planet.id,
      nickname: planet.name,
      activity: planet.activity_level,
      position: new THREE.Vector3(
        planet.coordinates.x,
        planet.coordinates.y,
        planet.coordinates.z,
      ),
      lastActiveAt: planet.last_active_at,
      satellites: decorations.satellites,
      asteroidBelt: decorations.asteroidBelt,
      starSentence: planet.star_sentence,
      partnerId: null,
      sharedAlbumCount: planet.shared_album_count ?? 0,
      shareId: planet.share_id ?? null,
      mosaicEnabled: planet.mosaic_enabled ?? false,
      mosaicFillRatio: planet.mosaic_fill_ratio ?? 0,
      mosaicImageUrl: planet.mosaic_image_url ?? null,
    };
  });

  // Resolve partner ids after all indices are assigned
  planets.forEach((planet, index) => {
    const apiPlanet = data.planets[index];
    if (!apiPlanet?.partner_id) return;
    const partnerIndex = idToIndex.get(apiPlanet.partner_id);
    if (partnerIndex != null) {
      planet.partnerId = partnerIndex;
    }
  });

  const links: StarChainLink[] = data.links
    .map((link) => {
      const from = idToIndex.get(link.source);
      const to = idToIndex.get(link.target);
      if (from == null || to == null) return null;
      return { from, to };
    })
    .filter((link): link is StarChainLink => link != null);

  return { planets, links };
}
