# UI Visual Audit Checklist (L4)

Run screenshot matrix: `npx playwright test ui-visual-matrix --project=visual-matrix`

Output: `test-results/ui-matrix/<screen>-<theme>-<viewport>.png`

## Per-screen checklist

- [x] Same-level text uses one semantic token (`text-fg`, `text-fg-muted`, `text-fg-subtle`)
- [x] Line height matches `type-*` scale (no ad-hoc `leading-*` on body copy)
- [x] Numbers use `type-mono` + `tabular-nums` (countdown, dates, pagination)
- [x] Icons align with text (`items-center`, icon `shrink-0`)
- [x] Touch targets ≥ 44×44px (icon buttons via `iconBtn`)
- [x] Focus ring visible (Tab), not clipped by `overflow-hidden`
- [x] Light mode: Share / Dashboard / Auth use `bg-app` + token surfaces (non-3D)
- [x] Spacing on 8px grid between adjacent blocks

## Screens (priority 12)

| #   | Screen                          | Matrix ID                     | Auth |
| --- | ------------------------------- | ----------------------------- | ---- |
| 1   | Home Hero + CTA                 | `01-home`                     | No   |
| 2   | Dashboard (with albums)         | `04-dashboard`                | Yes  |
| 3   | Dashboard empty                 | Manual / empty account        | —    |
| 4   | Album detail grid               | `05-album-detail`             | Yes  |
| 5   | Album reading mode + bottom bar | `08-album-reading`            | Yes  |
| 6   | Photo lightbox                  | Manual (click photo in album) | Yes  |
| 7   | Album settings modal            | `07-album-settings`           | Yes  |
| 8   | Diary timeline                  | `10-diary`                    | Yes  |
| 9   | Time capsule list               | `11-time-capsule`             | Yes  |
| 10  | Galaxy star chain               | `09-galaxy`                   | No   |
| 11  | Share page                      | `06-share`                    | No   |
| 12  | Login / register                | `02-login`, `03-register`     | No   |

## Matrix dimensions

| Viewport         | Theme        | Locale RTL          | Reduced motion                          |
| ---------------- | ------------ | ------------------- | --------------------------------------- |
| Desktop 1280×720 | dark / light | ar (sample on home) | `prefers-reduced-motion: reduce` (home) |

Mobile: iPhone 14 profile 390×844 (public routes only).

## Remaining polish (3D / immersive)

- Galaxy canvas & Book3D: use static Milky Way fallback under `prefers-reduced-motion`; full light-theme 3D pass deferred.
- Photo lightbox: add to matrix after stable `data-testid` on grid tiles.
