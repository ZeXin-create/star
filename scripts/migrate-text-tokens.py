#!/usr/bin/env python3
"""Migrate legacy Tailwind text color classes to semantic design tokens."""

from __future__ import annotations

import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / "src"

SKIP_SUFFIXES = {
    "galaxy-textures.ts",
    "book-textures.ts",
    "constellation-canvas.ts",
}

SKIP_DIRS = {
    "visual",
}

REPLACEMENTS = [
    ("text-white/90", "text-fg"),
    ("text-white/80", "text-fg"),
    ("text-white/70", "text-fg-muted"),
    ("text-white/60", "text-fg-muted"),
    ("text-white/55", "text-fg-muted"),
    ("text-white/50", "text-fg-muted"),
    ("text-white/45", "text-fg-muted"),
    ("text-white/40", "text-fg-subtle"),
    ("text-white/35", "text-fg-subtle"),
    ("text-white/30", "text-fg-subtle"),
    ("text-white/25", "text-fg-subtle"),
    ("text-white/20", "text-fg-subtle"),
    ("text-violet-300", "text-accent"),
    ("text-violet-200", "text-accent"),
    ("text-violet-100", "text-accent"),
    ("text-amber-300", "text-warm"),
    ("text-amber-200", "text-warm"),
    ("text-rose-400", "text-danger"),
    ("text-rose-300", "text-danger"),
    ("hover:text-white/90", "hover:text-fg"),
    ("hover:text-white/80", "hover:text-fg"),
    ("hover:text-white/70", "hover:text-fg-muted"),
    ("hover:text-violet-200", "hover:text-accent"),
    ("hover:text-violet-300", "hover:text-accent"),
]

# Standalone text-white (not opacity suffix, not already text-fg)
TEXT_WHITE_RE = re.compile(r"\btext-white\b(?!/)")

def should_skip(path: Path) -> bool:
    if path.name in SKIP_SUFFIXES:
        return True
    for part in path.parts:
        if part in SKIP_DIRS:
            return True
    return False

def migrate_file(path: Path) -> int:
    text = path.read_text(encoding="utf-8")
    original = text
    for old, new in REPLACEMENTS:
        text = text.replace(old, new)
    text = TEXT_WHITE_RE.sub("text-fg", text)
    if text != original:
        path.write_text(text, encoding="utf-8")
        return 1
    return 0

def main() -> None:
    changed = 0
    for path in ROOT.rglob("*"):
        if path.suffix not in {".tsx", ".ts", ".css"}:
            continue
        if should_skip(path):
            continue
        if path.name == "globals.css":
            continue
        changed += migrate_file(path)
    print(f"Updated {changed} files")

if __name__ == "__main__":
    main()
