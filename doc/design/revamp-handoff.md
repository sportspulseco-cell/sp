# UI revamp: handoff (26 December 2026)

The owner wants every app redesigned: livelier, easy to understand, and
controlled from one place. Read this with `guided-ui.md` before UI work.

## Decisions from the owner

- One change must reach every app. No per-app copies of design values.
- The current look is rejected, including the "live season pass" in season setup.
- Three first directions are also rejected: a drawn hockey rink, full team-colour
  jersey screens, and a dark dot-matrix scoreboard. Reason given: "not at all
  understandable". Do not revive them or their novelty devices.
- The next direction is NOT chosen. Agree on it with the owner, using reference
  products they like, before restyling any app.
- Vercel is off until about 3 January 2027. Verify locally or in CI until then.

## One design source

| Change | Edit only |
|---|---|
| Colours, shadows, tracking | `packages/ui/src/tokens.css` |
| Base styles and utilities for the consoles | `packages/ui/src/theme.css` |
| Radius, durations, animations, Tailwind names | `packages/ui/tailwind-preset.cjs` |
| Typefaces | `packages/ui/src/fonts.ts` |
| Buttons, cards, tables, navigation | `packages/ui/src/` |

`node scripts/check-design-source.mjs` fails when an app copies these. It
runs in the staging workflow.

## Checked

- Compiled CSS before and after: the four consoles lose no rule except the
  `sheen` glow, which now follows the accent.
- Landing now takes shared values, so its near-black surfaces, accent and
  shadows shift slightly. `next build` passed for landing.

## Not checked yet

- `next build` for player, team-admin, org-admin and superadmin.
- Any page in a browser after the move.

## Next steps

1. Build the four consoles, one at a time, and open each one.
2. Agree on the direction with the owner.
3. Replace status colours written as Tailwind palette classes (`bg-emerald-50`
   and similar) and fixed hex values with shared tokens. They ignore
   `tokens.css` today. `packages/ui/src/badge.tsx` and `alert.tsx` come first.
4. Bring repeated page layouts into `packages/ui`, then restyle there.
