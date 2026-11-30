---
name: design-system-guardian
description: >-
  Project-specific Design System Guardian for HalmitPOS. Enforces the Velodrome
  design system, centralized design tokens, canonical shared components, Light/Dark/System
  theme compliance, responsive standards, Anti-Slop + Apple HIG quality filtering,
  mandatory BrowserOS Neo visual verification, and evidence-based completion before
  any UI change is declared done.
---

# HalmitPOS Design System Guardian

Activate and follow this skill for every UI, styling, layout, component, theme, or visual QA task in HalmitPOS. Reference authoritative project documents instead of duplicating specifications.

## Mandatory Pre-Work Protocol

1. Read [AGENTS.md](../../../AGENTS.md) to confirm protected functionality, local-only Git boundaries, and quality gates.
2. Read [DESIGN.md](../../../DESIGN.md) to align with the approved **Velodrome** visual identity (Light, Dark, and System).
3. Read the applicable guides under `design-system/`:
   - [foundations.md](../../../design-system/foundations.md) & [design-tokens.md](../../../design-system/design-tokens.md)
   - [components.md](../../../design-system/components.md)
   - [layout.md](../../../design-system/layout.md), [navigation.md](../../../design-system/navigation.md), [responsive.md](../../../design-system/responsive.md)
   - [themes.md](../../../design-system/themes.md), [interactions.md](../../../design-system/interactions.md), [accessibility.md](../../../design-system/accessibility.md)
   - [TONE_OF_VOICE.md](../../../design-system/TONE_OF_VOICE.md) & [content-guidelines.md](../../../design-system/content-guidelines.md)
4. Inspect existing executable tokens in [apps/web/app/tokens.css](../../../apps/web/app/tokens.css) before adding or editing any style.
5. Inspect existing canonical shared components in [apps/web/components/design-system/index.ts](../../../apps/web/components/design-system/index.ts) and `/dev/design-system`.

## Strict Enforcement Rules

6. **Reuse canonical implementations**: Never create duplicate buttons, inputs, dialogs, sheets, cards, badges, or tables when an approved component in `@/components/design-system` covers the need.
7. **Prevent unauthorized token values**: Never hardcode hex/rgb surface, text, border, or chart colors in pages or components. Never reintroduce deprecated Passport/TDS blue (`#007CFF`, `#0064D2`), legacy forest green (`#294B38`), or Plus Jakarta Sans/Inter.
8. **Prevent inconsistent component overrides**: Fix root causes in shared tokens or shared components rather than piling page-specific overrides onto `styles.css`, `app-pages.css`, or module CSS.
9. **Protect functional & asset boundaries**: Preserve all rules in [docs/business-rules.md](../../../docs/business-rules.md), frozen product images, approved brand assets, Android bridge hooks, and ink-on-white receipt printing.
10. **Enforce Light, Dark, and System themes**: Every touched surface, control, overlay, chart, and state must pass in Light, Dark, and System modes with zero FOUC, zero reload, and zero state loss.
11. **Enforce responsive & shell standards**: Verify Mobile portrait/landscape, Tablet portrait/landscape, Desktop, breakpoint boundary widths (`±1px`), safe areas, `0px` horizontal overflow, and orientation state preservation.
12. **Enforce accessibility (WCAG 2.2 AA)**: Verify measured contrast (`>= 4.5:1` text, `>= 3:1` large text & UI boundaries), visible `:focus-visible` rings in Light and Dark, keyboard operation, `>= 44px` touch targets, `200%` zoom reflow, and `prefers-reduced-motion`.
13. **Apply Anti-Slop & Apple HIG lenses**: Use Anti-Slop During Mode while building and After Mode while auditing. Reject decorative gradients, unnecessary shadows, neon/glowing dark surfaces, buzzword copy, and fake data without overriding `DESIGN.md`.

## Mandatory BrowserOS Neo Verification Loop

14. Open the actual local application in **BrowserOS Neo** (`browseros-neo`) using an agent-owned tab; never rely on compilation or source review alone.
15. Capture baseline evidence before visual edits and post-edit evidence after changes under `artifacts/ui-verification/`.
16. Follow the matrices in [quality/device-matrix.md](../../../quality/device-matrix.md), [quality/theme-verification.md](../../../quality/theme-verification.md), and [quality/browser-verification.md](../../../quality/browser-verification.md).
17. Review actual rendered screenshots critically as a Principal Product Designer.
18. When defects are found, fix their underlying shared token, layout, or component root cause.
19. Repeat BrowserOS Neo verification across all affected routes, consumers, themes, and viewports until clean.

## Technical Regression & Completion Gate

20. Run technical checks: `pnpm --filter @pos/web typecheck`, `pnpm --filter @pos/web lint`, `pnpm --filter @pos/web test`, `node scripts/audit-design-system.mjs`, and production build (`NEXT_DIST_DIR=.next-verify-build pnpm --filter @pos/web build`).
21. Collect real evidence paths and audit outputs; never fabricate screenshots, contrast claims, or physical-device results.
22. **Reject premature completion**: Verify every applicable gate (Gates A through H in [quality/acceptance-criteria.md](../../../quality/acceptance-criteria.md)) and report honest statuses (`PASS`, `FAIL`, `BLOCKED`, `NOT TESTED`, `NOT APPLICABLE`).
