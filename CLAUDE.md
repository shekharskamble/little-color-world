# CLAUDE.md: Little Color World

Premium, offline-first coloring app for ages 2–5. iPad-first, landscape, paid upfront, no ads/IAP/accounts/tracking.

## Source of truth
Read before non-trivial work, and update when requirements, architecture, or status change:
- docs/PRODUCT.md: what we are building and explicit non-goals
- docs/ARCHITECTURE.md: layering, data models, key decisions
- docs/UX.md: toddler UX rules, layout, tokens
- docs/ROADMAP.md: phases, milestones, **open decisions**
- docs/ARTWORK_PIPELINE.md, docs/CONTENT_DELIVERY.md
- docs/ASO.md: App Store listing text, screenshots, preview video and how to remake them
- docs/PROGRESS.md: append an entry after every milestone (what changed, how it was verified, what is next)

## Commands
- `npm run typecheck`, `npm run lint`, `npm test`: run all three after every change
- `npx expo start --port 8082`: dev server (8081 is often used by another local project); `i` for the iOS simulator (choose an iPad)
- `npm run lcw -- page import <file.svg> --theme <id>`: turn an Inkscape SVG into a page (docs/ARTWORK_PIPELINE.md). `page validate`, `page preview <id>`, `page export-svg <id>`, `index`.
- `npm run lcw -- number candidates | pick <pageId> | add <file.json> | validate | labels`: Color by Number pictures (`labels` re-saves number spots after a page's artwork changes) (tools/lcw/number.ts)
- `npm run lcw -- dots add <numberItemId> [count] | redo | validate`: Dot to Dot pictures, dots traced from the page's silhouette (`redo` re-traces after a page's artwork changes) (tools/lcw/dots.ts)
- `npm run lcw -- trace add <pageId...> | redo`: Trace pictures, the page's outer outline as 2–5 strokes (tools/lcw/trace.ts). `tools/tracing/generate.ts` (letters) keeps them when it rewrites content/trace.json
- `npx expo install <pkg>`: **always** use this for native packages; then `npm run doctor`
- Expo changes every SDK. Check installed `.d.ts` files or https://docs.expo.dev/versions/v58.0.0/ before using an API from memory. Known gotchas: docs/ARCHITECTURE.md §13.

## Hard rules
- TypeScript strict. No `any` without a comment explaining why.
- `src/engine/**` and `src/content/schema/**` are pure TS: no imports from react, react-native, expo-*, or @shopify/react-native-skia.
- No new dependency without a stated reason. Never add analytics, ads, crash reporting, Firebase/Supabase SDKs, expo-updates, or auth. (Firebase **Hosting** serves the content packs as plain files, owner decision 2026-11-13; the app contains no Firebase code.)
- Network access only in `src/features/content-updates`: one check for new pictures per app launch while the app is open (decision D7, revised 2026-11-13), never in the background. Plain GETs of public files, no identifiers sent. HTTPS + host allowlist + size limits + timeouts + signed manifest + SHA-256 on every file + full page validation before install (docs/CONTENT_DELIVERY.md).
- Remote content is data only. Never eval, download JS, or download shaders.
- Outlines always render above fills. Fills are drawn as region paths with a shader, not as clip stacks.
- Undo history stores commands, never bitmaps.
- Do not substitute placeholder behavior for required behavior silently. If something is stubbed, say so in PROGRESS.md and in the UI for developers.
- Ask before destructive operations (deleting files or data, rewriting git history, removing caches).
- No recurring costs without the owner's approval.
- Do not claim something works without a test or a described manual verification.

## Layout
`src/app` routes (thin) · `src/features/<name>` feature UI + hooks · `src/ui` design system · `src/render` Skia adapters · `src/engine` pure logic · `src/content` schema + registry · `src/persistence` SQLite · `content/` bundled page JSON.

## Conventions
- Small components; feature folders under `src/features/<name>`.
- Region IDs: `^[a-z][a-z0-9_-]*$`, stable across content versions.
- Tests live next to code as `*.test.ts`. Persistence tests use `src/test-utils/nodeSqlite.ts` with `/** @jest-environment node */`.
- Avoid file names that differ only by case (macOS is case-insensitive).
