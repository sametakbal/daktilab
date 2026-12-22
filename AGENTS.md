# daktilab (Frontend)

SolidJS 1.9 + TypeScript (strict) + Tailwind CSS v4 + Vite 8 + Vitest 5 touch-typing web app.

## Commands

- `npm run dev` — Dev server at `http://localhost:5173`
- `npm test` — Run Vitest suite (`vitest run`, Node environment)
- `npm run build` — Type-check (`tsc --noEmit`) and static production build (`dist/`)

Always run `npm test` and `npm run build` after changes to `src/engine/`, `src/curriculum/`, `src/layouts/`, `src/store/`, or `src/i18n/`.

## Architecture & Invariants

- **Pure Engine & Curriculum**: `src/engine/` and `src/curriculum/` must remain pure, UI-independent modules (no DOM or Solid reactivity) so they stay fast and testable in Vitest's Node environment.
- **Curriculum Guarantees** (enforced by `src/curriculum/curriculum.test.ts`):
  - Every key in a layout must map to a finger in `src/layouts/physical.ts` (`FINGER_OF`).
  - Lesson exercises may only contain characters in `lesson.allowed` plus space (`" "`).
  - Every allowed character must be typeable via `strokeFor(layout, ch)`.
  - `buildExercises` must be deterministic for a given `attempt`.
- **Offline-First & Progress Sync**:
  - Progress always persists to `localStorage`; backend features must degrade gracefully when env vars are unset.
  - `mergeProgress` in `src/store/sync.ts` must remain idempotent (per-field max for lessons/bigrams, richer sample count for char stats, deduplicated history capped at `HISTORY_LIMIT = 500`).
  - Solid store proxies cannot be `structuredClone`'d; use a JSON round-trip when snapshotting store state.
- **i18n**: Keep `src/i18n/tr.ts` and `src/i18n/en.ts` keys in sync (`Dict` type is derived from `tr.ts`).
- **Static Deployment**: Uses `HashRouter` and `base: "./"` in `vite.config.ts`; keep public asset paths relative (`./...`).
- **Secrets**: Never prefix server-only keys (e.g., `SUPABASE_SERVICE_ROLE_KEY`) with `VITE_`, as Vite bundles `VITE_*` variables into client JS.
