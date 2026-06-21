# UI Component Specs (L3)

Component-level layout and typography locks. When editing these components, match this spec.

## Dashboard album card (`DashboardAlbumCard`)

| Property              | Value                              |
| --------------------- | ---------------------------------- |
| Cover aspect          | `aspect-[4/3]` (all breakpoints)   |
| Title                 | `type-heading text-fg`             |
| Share code / meta     | `type-meta type-mono`              |
| Card padding (footer) | `p-[var(--space-card)]` / `sm:p-4` |
| Hover                 | `glassCard` (`-translate-y-1.5`)   |

## Modal (`Modal` + `modalPanel`)

| Property       | Value                              |
| -------------- | ---------------------------------- |
| Max width      | `max-w-lg` (default) or `max-w-md` |
| Panel padding  | `p-6`                              |
| Title          | `type-title text-fg`               |
| Footer actions | `gap-3`                            |
| Z-index        | `z-modal` (`--z-modal: 50`)        |
| Backdrop       | `modalBackdrop`                    |

## Photo grid cell

| Property    | Value                          |
| ----------- | ------------------------------ |
| Cell aspect | `aspect-square`                |
| Caption     | `type-meta`                    |
| Border      | `border-[var(--color-border)]` |

## Galaxy interaction FAB

| Property | Value                                             |
| -------- | ------------------------------------------------- |
| Position | `offset-bottom-fab` + `left-1/2 -translate-x-1/2` |
| Panel    | `safe-bottom` on sheet container                  |

## Album reading mode bar

| Property       | Value            |
| -------------- | ---------------- |
| Z-index        | `z-reading-bar`  |
| Bottom padding | `safe-bottom`    |
| Button gap     | `gap-2 sm:gap-3` |

## Toast

| Property | Value              |
| -------- | ------------------ |
| Z-index  | `z-toast`          |
| Colors   | `--toast-*` tokens |

## Lightbox

| Property | Value                 |
| -------- | --------------------- |
| Z-index  | `z-lightbox`          |
| Counter  | `type-meta type-mono` |

## Empty state

| Property       | Value                                                |
| -------------- | ---------------------------------------------------- |
| Title          | `type-heading` or `font-serif text-xl text-fg-muted` |
| Description    | `type-body-sm text-fg-subtle`                        |
| Icon container | `h-28 w-28` for `coalesce` variant                   |
