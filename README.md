<p align="center">
  <img src="https://raw.githubusercontent.com/gwinnem/keystone-dashboard-layout/main/packages/vue/docs/dashboard-preview.svg" width="500" alt="Keystone Dashboard Layout — a draggable, resizable dashboard grid preview">
</p>

# keystone-dashboard-layout

A multi-framework monorepo for a responsive, dynamic **dashboard grid layout**
component — draggable, resizable panels with collision handling, responsive
breakpoints, and compaction. Not a data table/grid; think `react-grid-layout`
or `gridstack.js`, but implemented as one shared engine wrapped by four
independent, idiomatic framework packages.

## Packages

| Package | Framework | Status | Changelog |
| --- | --- | --- | --- |
| [`packages/core`](./packages/core) | None (framework-agnostic) | Shared engine, in active use by all four framework packages | [CHANGELOG.md](./packages/core/CHANGELOG.md) |
| [`packages/vue`](./packages/vue) | Vue 3 | Reference implementation, feature-complete | [CHANGELOG.md](./packages/vue/CHANGELOG.md) |
| [`packages/react`](./packages/react) | React 18/19 | Full feature parity with Vue | [CHANGELOG.md](./packages/react/CHANGELOG.md) |
| [`packages/angular`](./packages/angular) | Angular 17–19 | Full feature parity with Vue | [CHANGELOG.md](./packages/angular/CHANGELOG.md) |
| [`packages/svelte`](./packages/svelte) | Svelte 5 | Pre-release (0.1.0), feature parity with Vue in progress | [CHANGELOG.md](./packages/svelte/CHANGELOG.md) once versioned |

`keystone-dashboard-layout-core` holds the framework-agnostic algorithms
— bin-packing, collision detection, compaction, responsive breakpoints,
alignment guides/snapping, validators, serialization, SVG export, and a
native Pointer-Events-based drag/resize engine — shared by all four
framework packages, so each one builds on one implementation of the
hard, easy-to-get-subtly-wrong parts rather than maintaining its own
copy. See [`packages/core/README.md`](./packages/core/README.md) for
details.

The Vue package is the origin of this project (formerly
`vue-responsive-grid-layout` / `vue-ts-responsive-grid-layout` on npm)
and remains the reference implementation each port is checked against.
See each package's own README for its full feature list and usage —
[`packages/vue/README.md`](./packages/vue/README.md),
[`packages/react/README.md`](./packages/react/README.md),
[`packages/angular/README.md`](./packages/angular/README.md),
[`packages/svelte/README.md`](./packages/svelte/README.md).

Angular's own port had a real, confirmed behavioral bug found and
fixed during its own parity work against Vue: `enableUndoRedo` wasn't
tracking externally-driven `layout` length changes (only drag/resize/
`duplicateItem`/`compactNow`), despite the component's own doc
comments claiming it did. Fixed in `GridLayoutComponent` directly —
see that file's own `commitUndoPoint`/`lastSnapshot` doc comments for
the full account.

## Tooling

- **Package manager:** pnpm workspaces (`pnpm-workspace.yaml`) — covers
  `packages/*` only. `astro-docs/`, `angular-examples-app/` and
  `svelte-examples-app/` are each deliberately **separate, standalone projects** with their own
  `package.json`/`pnpm-workspace.yaml`, not part of this root workspace
  — see "Documentation & examples" below for why, and how to run each.
- **Task runner:** [Turborepo](https://turborepo.com) (`turbo.json`)
- **TypeScript:** shared base config at [`tsconfig.base.json`](./tsconfig.base.json), extended per package

## Getting started

```bash
pnpm install
pnpm build        # turbo run build, respecting package dependencies
pnpm dev          # turbo run dev
pnpm test         # turbo run test
pnpm lint
pnpm typecheck
```

This covers `packages/core`, `packages/vue`, `packages/react`,
`packages/angular` and `packages/svelte` only — see "Documentation & examples" below for the
standalone projects these commands don't reach.

Per-package commands work as usual from within a package directory, or via
pnpm's `--filter`:

```bash
pnpm --filter keystone-dashboard-layout-vue dev
pnpm --filter keystone-dashboard-layout-vue test:e2e
```

## Documentation & examples

The documentation site lives in [`astro-docs/`](./astro-docs) — Astro +
Starlight, with live, interactive Vue and React examples embedded
directly as Astro islands. It's a separate, standalone project (its
own `README.md`/`package.json`/`pnpm-workspace.yaml`, deliberately
outside this root workspace), so install and run it from within its
own directory:

```bash
cd astro-docs
pnpm install
pnpm dev
```

Angular's own interactive examples live in a second standalone app,
[`angular-examples-app/`](./angular-examples-app) — a real Angular CLI
project, not embedded in `astro-docs` as an Astro island. The
community `@analogjs/astro-angular` integration that would have made
that possible proved too fragile for this project's own needs (see
that app's own README for the full account of what was tried and why
it didn't work out); Angular's examples run through Angular's own
native CLI/esbuild build instead, independently:

```bash
cd angular-examples-app
pnpm install
pnpm dev
```

Svelte's examples live in a third standalone app,
[`svelte-examples-app/`](./svelte-examples-app), which consumes the built
packages:

```bash
cd svelte-examples-app
pnpm install
pnpm dev
```

## Repository layout

```
.
├── packages/
│   ├── core/              # framework-agnostic algorithms, shared by the four below
│   ├── vue/               # reference implementation (Vue 3)
│   ├── react/             # React port (full feature parity with Vue)
│   ├── angular/           # Angular port (full feature parity with Vue)
│   └── svelte/            # Svelte 5 port (pre-release)
├── astro-docs/            # documentation site (Astro + Starlight) — standalone, own workspace
├── angular-examples-app/  # Angular's own live examples — standalone, own workspace
├── svelte-examples-app/   # Svelte's own live examples — standalone, own workspace
├── scripts/               # repo-level scripts, including the checks the packages share
├── styles/                # SCSS partial shared by the React and Angular packages
├── pnpm-workspace.yaml    # covers packages/* only
├── turbo.json
└── tsconfig.base.json
```

## Donate

If you enjoyed this project — or just feeling generous, consider buying me a 🍺. Cheers!

<a href="https://paypal.me/gwinnem/">
    <img src="https://raw.githubusercontent.com/gwinnem/vue-responsive-grid-layout/dev/docs/paypal-images/blue.svg" height="40" alt="paypal">
</a>

## License

MIT — see [LICENSE](./LICENSE).
