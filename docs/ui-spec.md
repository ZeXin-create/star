# Stellar Memories — UI Design Specification

This document is the **design constitution** for all 2D UI. New UI must not use unregistered hex colors or ad-hoc `text-white/xx` opacity classes.

## Registered color palette

| Name             | Hex       | Token                                   | Usage                        |
| ---------------- | --------- | --------------------------------------- | ---------------------------- |
| Deep space bg    | `#030014` | `--color-bg`                            | Page background              |
| Elevated surface | `#0a0520` | `--color-bg-elevated`                   | Modals, panels               |
| Primary purple   | `#7c3aed` | `--color-primary`                       | Primary buttons, CTA         |
| Accent purple    | `#a78bfa` | `--color-accent`, `--text-accent`       | Links, stars, highlights     |
| Warm gold        | `#fbbf24` | `--color-warning`, `--text-accent-warm` | Countdown, stardust          |
| Pink accent      | `#f9a8d4` | `--color-accent-pink`                   | Toast progress gradient only |
| Success          | `#34d399` | `--color-success`                       | Success states               |
| Danger           | `#fb7185` | `--color-error`, `--text-danger`        | Delete, errors               |

**Do not introduce new purple or gold shades** without updating this table and `design-tokens.css`.

## Text roles (one token per role)

| Role        | Token                | CSS class         | Do not use                           |
| ----------- | -------------------- | ----------------- | ------------------------------------ |
| Primary     | `--text-primary`     | `.text-fg`        | `text-white`                         |
| Secondary   | `--text-secondary`   | `.text-fg-muted`  | `text-white/50`, `/55`, `/60`, `/70` |
| Tertiary    | `--text-tertiary`    | `.text-fg-subtle` | `text-white/30`, `/35`, `/40`        |
| Accent      | `--text-accent`      | `.text-accent`    | `text-violet-300`, `text-violet-200` |
| Warm accent | `--text-accent-warm` | `.text-warm`      | `text-amber-200`, `text-amber-300`   |
| Danger      | `--text-danger`      | `.text-danger`    | `text-rose-400`, `text-rose-300`     |

### Typography combos

| Class           | Use                                      |
| --------------- | ---------------------------------------- |
| `.type-display` | Page hero titles                         |
| `.type-title`   | Modal / section titles                   |
| `.type-heading` | Card titles                              |
| `.type-body`    | Body copy                                |
| `.type-body-sm` | Compact body                             |
| `.type-meta`    | Dates, timestamps, metadata              |
| `.type-label`   | Form labels                              |
| `.type-link`    | Inline links                             |
| `.type-mono`    | Codes, countdown digits (`tabular-nums`) |

## Spacing (4px grid)

| Token               | Value | Usage                          |
| ------------------- | ----- | ------------------------------ |
| `--space-page-x`    | 24px  | `pageShell` horizontal padding |
| `--space-page-x-sm` | 48px  | `pageShell` at `sm+`           |
| `--space-section`   | 32px  | Section gaps                   |
| `--space-card`      | 16px  | Card interior padding          |
| `--space-inline`    | 8px   | Inline icon gaps               |

## Radius

| Token           | Value  | Use          |
| --------------- | ------ | ------------ |
| `--radius-full` | 9999px | Chips, pills |
| `--radius-md`   | 12px   | Inputs       |
| `--radius-lg`   | 16px   | Cards        |
| `--radius-xl`   | 20px   | Large panels |

## Z-index scale

| Token               | Value | Use                    |
| ------------------- | ----- | ---------------------- |
| `--z-sticky-header` | 20    | `ScrollBlurHeader`     |
| `--z-reading-bar`   | 30    | Album reading mode bar |
| `--z-dropdown`      | 40    | Menus, context menus   |
| `--z-modal`         | 50    | Modals                 |
| `--z-toast`         | 70    | Toasts                 |
| `--z-lightbox`      | 100   | Photo lightbox         |
| `--z-skip-link`     | 10000 | Skip to content        |

Use utility classes: `.z-modal`, `.z-lightbox`, etc.

## Safe area bottom offsets

| Token                      | Formula                                  |
| -------------------------- | ---------------------------------------- |
| `--offset-bottom-floating` | `max(1rem, env(safe-area-inset-bottom))` |
| `--offset-bottom-fab`      | floating offset + 3.5rem                 |

CSS utilities: `.offset-bottom-floating`, `.offset-bottom-fab`, `.safe-bottom` (padding).

## Whitelist (exceptions)

These areas may use raw colors for WebGL / canvas / shaders:

- `src/lib/galaxy-textures.ts`, `src/lib/book-textures.ts`
- `src/lib/constellation-canvas.ts`
- `src/components/visual/*` (star warp canvas)
- Three.js materials inside galaxy/book scenes

  /_ Atmospheric overlays — warm text on amber surfaces (exception) _/
  - `MoonlightBoxOverlay`, ritual/capsule amber panels: `text-amber-100` on `--color-bg-elevated` tints

## Enforcement

```bash
rg 'text-white/[0-9]+' src --count-matches   # target: 0 outside whitelist
rg 'text-violet-300|text-amber-200' src    # target: 0 outside whitelist
```

Run `python3 scripts/migrate-text-tokens.py` after bulk edits.

## Visual audit

See `e2e/ui-visual-matrix.spec.ts` and `docs/ui-component-specs.md`.
