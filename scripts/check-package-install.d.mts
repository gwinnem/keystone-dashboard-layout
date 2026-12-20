/** Declarations for `check-package-install.mjs`, so a TypeScript spec can import its helpers. */

/**
 * Lists the names a built ES module exports, by reading its source text (`export { a, b as c }` and `export const|let|var|function|class`).
 * `export *` is not followed.
 */
export function listStaticExports(source: string): Set<string>;

/** Options of {@link checkPackageInstall}. */
export interface ICheckPackageInstallOptions {
  packageRoot: string;
  expectedNamedExports: string[];
  peerInstallSpecs?: string[];
  importFirst?: string[];
  buildOutput?: string;
  installLocalCore?: boolean;
  staticExportCheck?: boolean;
}

/** Packs, installs and inspects one package as a consumer would. Exits the process non-zero on failure. */
export function checkPackageInstall(options: ICheckPackageInstallOptions): void;
