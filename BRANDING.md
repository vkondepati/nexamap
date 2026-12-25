# NexaMap Branding

This document contains logo concepts, color palettes, typography, and usage guidance for the NexaMap project.

## Logo Concepts

1. Icon + Wordmark
   - A compact geometric icon representing a stylized map pin merged with an "N". Use alongside the full `NexaMap` wordmark for headers and marketing.

2. Wordmark Only
   - Clean sans-serif wordmark spelling `NexaMap` with a distinctive ligature on the "N" or stylized "x" to create brand recognition.

3. Monochrome Mark
   - Single-color silhouette of the icon for favicons, app launcher, and one-color prints.

4. Minimal Favicon
   - Square or rounded glyph (icon only) for browser tabs and mobile icons.

## Usage Guidelines

- Clear space: keep a margin equal to the height of the letter "x" in the wordmark around the logo.
- Minimum sizes: Wordmark should not appear smaller than 120px width for legibility; icon-only 24px.
- Do not stretch or distort; use provided SVGs.

## Color Palettes

Primary Palette (modern, trustworthy)

- Nexa Blue: #0B66D0 (primary)
- Deep Navy: #072A4D (accent)
- Sky Teal: #17B3A7 (accent/interactive)
- White: #FFFFFF
- Charcoal: #121212 (text)

Secondary Palette (data/contrast)

- Amber: #FFB020
- Slate: #6B7280
- Mint: #9AE6B4

Accessibility notes: ensure contrast ratios meet WCAG 2.1 AA for text overlays; prefer White or Charcoal for text depending on background.

## Typography

- Headings: Inter or System Sans — semi-bold
- Body: Inter / Roboto / System Sans — regular
- Monospace: Fira Code or system monospace for code snippets

## Iconography & Style

- Use flat geometric icons with 2–3 colors from the palette.
- Prefer 2px stroke for line icons; 16px grid for small icons.

## Taglines (short)

- NexaMap — Precision mapping, simplified
- NexaMap — Map. Analyze. Decide.
- NexaMap — Spatial insight, at a glance

## Assets included

- `resources/icons/nexamap-wordmark.svg` — wordmark + icon horizontal
- `resources/icons/nexamap-icon.svg` — stand-alone icon
- `resources/icons/nexamap-monochrome.svg` — single color variant
- `resources/icons/nexamap-favicon.svg` — favicon square
- `electron-app/build/icon.png` — 1024×1024 app icon rendered from
  `nexamap-icon.svg` (`npm run icon --prefix electron-app`)
