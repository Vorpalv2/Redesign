# DESIGN.md — Aakash (`@Vorpalv2`) Personal Portfolio

## Art Direction Brief
- **Visual Thesis:** Swiss Editorial × Industrial Hardware Artifact × Nostalgic Desktop OS — inspired by the visual discipline, red/white typographic polarity, geometric morphing metaphors, and playful retro-desktop climax of `https://neutomni.com/`, fully re-authored as Aakash's personal engineering portfolio.
- **Compatible Web-Design Skills Applied:** `frontend-design`, `build-awwwards-quality-sites`, `tailwind-design-system`, `gsap-react`, `gsap-scrolltrigger`.
- **Identity & Copy System:** 100% original personal copy grounded in Aakash's real background (Full-Stack Developer, Software Architect, AI Engineer, Embedded Systems Engineer based in New Delhi, India).

## Color Tokens
- `--color-canvas`: `#FFFFFF` (primary editorial light background)
- `--color-crimson`: `#CF1830` (primary brand ink, wordmark, process cards, CTA morph badge, footer)
- `--color-crimson-deep`: `#AE1227` (hover/active crimson state)
- `--color-obsidian`: `#141414` (full-bleed dark showcase stage)
- `--color-surface`: `#F6F6F6` (retro window / code surface)
- `--color-sky-top`: `#74B8FA` / `--color-sky-mid`: `#ABD4FD` (atmospheric capabilities sky bloom)

## Typography System (3-Voice Editorial Mix)
1. **Neo-Grotesque Sans (`Plus Jakarta Sans`):** Primary headlines, card copy, navigation.
2. **High-Contrast Editorial Italic Serif (`Newsreader` italic):** Mid-sentence emotional turns, oval pill labels, email signature.
3. **Technical Monospace (`JetBrains Mono`, `tabular-nums`):** Live IST clock, equations, index markers (`01`–`04`), spec codes, `FAQ.md` line numbers, `[ LET'S TALK ]`.
4. **Custom Geometric Display Wordmark (`AAKASH`):** Original full-bleed SVG architectural wordmark anchored at hero top (crimson on white) and footer bottom (white on crimson).

## Motion & Smooth-Scroll Architecture
- **Smooth-Scroll Engine:** `lenis` (sole engine, synced with `gsap.ticker` and `ScrollTrigger.update`, bypassed under `prefers-reduced-motion: reduce`).
- **Animation Engine:** `gsap` + `@gsap/react` (`useGSAP`) + `ScrollTrigger`.
- **Three.js Decision:** Omitted intentionally — the visual language relies on razor-sharp 2D Canvas geometry, CSS 3D card flips, diagonal `clip-path` wipes, and interactive SVG polygon morphing (matching the reference's crisp 2D/SVG craft without unnecessary WebGL weight).

## Asset Provenance
- `public/images/aakash-portrait.jpg`: User's authentic GitHub profile photograph (`https://avatars.githubusercontent.com/u/69043458?v=4`).
- `public/images/project-rag.jpg`, `project-agent.jpg`, `project-hardware.jpg`, `project-styleout.jpg`: Original studio visuals generated for Aakash's real projects.
- `public/images/desktop-wallpaper.jpg`: Original sunlit hillside desktop landscape generated for the interactive desktop section.
- UI icons: Solar icon set via `@iconify/react`.
