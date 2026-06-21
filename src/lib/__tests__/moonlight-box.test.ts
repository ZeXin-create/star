import { describe, expect, it } from "vitest";
import {
  getPhotoAgeWeight,
  getPhotoTimestamp,
  pickWeightedRandomPhoto,
} from "@/lib/moonlight-box";
import type { PhotoItem } from "@/lib/api";

function photo(id: string, takenAt: string | null, updatedAt?: string | null): PhotoItem {
  return {
    id,
    display_url: `/uploads/${id}.jpg`,
    original_url: `/uploads/${id}.jpg`,
    caption: null,
    order_index: 0,
    taken_at: takenAt,
    updated_at: updatedAt ?? null,
  };
}

describe("moonlight-box", () => {
  const now = new Date("2026-06-15T12:00:00Z").getTime();

  it("prefers taken_at over updated_at", () => {
    const p = photo("a", "2020-01-01", "2026-01-01");
    expect(getPhotoTimestamp(p, now)).toBe(new Date("2020-01-01").getTime());
  });

  it("assigns higher weight to older photos", () => {
    const old = photo("old", "2020-01-01");
    const recent = photo("new", "2026-06-01");
    expect(getPhotoAgeWeight(old, now)).toBeGreaterThan(getPhotoAgeWeight(recent, now));
  });

  it("favors older photos over many draws", () => {
    const old = photo("old", "2018-06-01");
    const recent = photo("new", "2026-06-01");
    let oldHits = 0;
    for (let i = 0; i < 500; i++) {
      const picked = pickWeightedRandomPhoto([old, recent], () => Math.random(), now);
      if (picked?.id === "old") oldHits += 1;
    }
    expect(oldHits).toBeGreaterThan(250);
  });

  it("returns null for empty list", () => {
    expect(pickWeightedRandomPhoto([])).toBeNull();
  });
});
