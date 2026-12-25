# Keystone Dashboard Layout: Svelte examples

A standalone Svelte app, not part of the pnpm workspace (same choice as `astro-docs` and `angular-examples-app`), with a live
example of each feature of `keystone-dashboard-layout-svelte`. It consumes the built packages, as an app of yours would.

## Run it

From the repository root, build the packages once:

```sh
pnpm --filter keystone-dashboard-layout-core build
pnpm --filter keystone-dashboard-layout-svelte build
```

Then, in this directory:

```sh
pnpm install
pnpm dev
```

It serves at `http://localhost:4300/`. Build a static bundle with `pnpm build`.

## Examples

One example for each feature of `keystone-dashboard-layout-svelte`, each a single file in `src/examples/`, listed in
`src/examples.ts`. The release checklist in the documentation site says how the app is checked and deployed.

## License

MIT
