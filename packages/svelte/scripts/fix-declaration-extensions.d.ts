/** Rewrites, in place, every `.d.ts` file below `distDir` so its relative specifiers carry an explicit `.js` extension. */
export function fixDistDeclarations(distDir: string): void;
