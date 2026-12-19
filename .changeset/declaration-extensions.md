---
"keystone-dashboard-layout-core": patch
"keystone-dashboard-layout-vue": patch
"keystone-dashboard-layout-react": patch
---

Fix the published type declarations under `moduleResolution` node16/nodenext: relative imports in the `.d.ts` files now carry explicit `.js` extensions, so the exports no longer fall back to `any` and `tsc --skipLibCheck false` no longer fails (#10).
