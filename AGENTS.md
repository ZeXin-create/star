<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.

<!-- END:nextjs-agent-rules -->

## UI design system

All 2D UI must follow **[docs/ui-spec.md](docs/ui-spec.md)**:

- Use semantic text classes: `text-fg`, `text-fg-muted`, `text-fg-subtle`, `text-accent`, `text-warm`, `text-danger`
- Do not add unregistered hex colors or `text-white/xx` opacity utilities
- Component layout locks: [docs/ui-component-specs.md](docs/ui-component-specs.md)
- Migrate legacy classes: `python3 scripts/migrate-text-tokens.py`
