import { fileURLToPath } from "node:url";

import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";
import { viteStaticCopy } from "vite-plugin-static-copy";

import { pageHistoryFallback } from "#scripts/build/vite-spa-fallback.ts";
import { prebootstrapConfiguration } from "#scripts/build/vite-startup.ts";

/**
 * Groups stable third-party dependencies into cacheable production chunks.
 *
 * @remarks
 * Application route chunks stay independently split while large vendor
 * families are grouped for long-term caching. PDF.js remains in its existing
 * dynamic chunk so opening a preview does not force it into initial startup.
 *
 * @param id - Module identifier resolved by Rollup.
 *
 * @returns Vendor chunk name, or undefined to retain default splitting.
 *
 */
function getManualChunk(id: string): string | undefined {
  const isNodeModule = id.includes("/node_modules/");
  if (!isNodeModule) {
    return undefined;
  }
  const isPdf = id.includes("pdfjs-dist");
  if (isPdf) {
    return undefined;
  }
  const isLazyFormDependency =
    id.includes("react-hook-form") || id.includes("@hookform");
  if (isLazyFormDependency) {
    return undefined;
  }
  const isReact =
    id.includes("/node_modules/react/") ||
    id.includes("/node_modules/react-dom/") ||
    id.includes("/node_modules/scheduler/");
  if (isReact) {
    return "react-vendor";
  }
  const isQuery = id.includes("@tanstack");
  if (isQuery) {
    return "query-vendor";
  }
  const isValidation = id.includes("/node_modules/zod/");
  if (isValidation) {
    return "validation-vendor";
  }
  const isI18n =
    id.includes("/node_modules/i18next/") ||
    id.includes("/node_modules/react-i18next/");
  if (isI18n) {
    return "i18n-vendor";
  }
  const isUi =
    id.includes("/node_modules/@nex-ui/") ||
    id.includes("/node_modules/@gabrielalmeidaflores/nex-ui/") ||
    id.includes("/node_modules/@floating-ui/") ||
    id.includes("/node_modules/lucide-react/") ||
    id.includes("/node_modules/tabbable/");
  if (isUi) {
    return "ui-vendor";
  }
  return undefined;
}

export default defineConfig(({ mode }) => ({
  appType: "mpa",
  plugins: [
    pageHistoryFallback(),
    prebootstrapConfiguration(
      loadEnv(mode, process.cwd(), "VITE_")["VITE_APP_LOCALE"],
    ),
    react(),
    viteStaticCopy({
      targets: [
        ...(mode === "production"
          ? [
              {
                src: "public/branding/*",
                dest: "branding",
                rename: { stripBase: true as const },
              },
            ]
          : []),
        {
          src: "node_modules/pdfjs-dist/cmaps/*",
          dest: "pdfjs/cmaps",
          rename: { stripBase: true },
        },
        {
          src: "node_modules/pdfjs-dist/standard_fonts/*",
          dest: "pdfjs/standard_fonts",
          rename: { stripBase: true },
        },
        {
          src: "node_modules/pdfjs-dist/wasm/*",
          dest: "pdfjs/wasm",
          rename: { stripBase: true },
        },
      ],
    }),
  ],
  publicDir: mode === "production" ? false : "public",
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: getManualChunk,
      },
    },
  },
}));
