import type { IncomingMessage } from "node:http";
import type { Plugin, PreviewServer, ViteDevServer } from "vite";

/**
 * Determines whether an incoming request can address a client-side page.
 *
 * @remarks
 * API paths and file-like paths must reach the server's normal 404 handling
 * instead of receiving an HTML application document.
 *
 * @param request - Incoming development or preview request.
 *
 * @returns Whether the SPA entry point may serve the request.
 *
 */
export function isPageRequest(request: IncomingMessage): boolean {
  const isRead = request.method === "GET" || request.method === "HEAD";
  const accept = request.headers.accept ?? "";
  const acceptsHtml = accept.includes("text/html") || accept.includes("*/*");
  const rawPath = (request.url ?? "/").split("?")[0] ?? "/";
  let path: string;
  try {
    path = decodeURIComponent(rawPath);
  } catch {
    return false;
  }
  const isApi = path === "/api" || path.startsWith("/api/");
  const isInternal = path.startsWith("/@");
  const isFile = path.split("/").at(-1)?.includes(".") ?? false;
  return isRead && acceptsHtml && !isApi && !isInternal && !isFile;
}

/**
 * Installs a page-only history fallback before Vite's normal middleware.
 *
 * @remarks
 * The browser keeps its original URL while Vite serves the entry document.
 *
 * @param server - Development or preview server with Connect middleware.
 *
 * @returns Nothing; the middleware is registered on the supplied server.
 *
 */
function installFallback(server: ViteDevServer | PreviewServer): void {
  server.middlewares.use((request, _response, next) => {
    const shouldRewrite = isPageRequest(request);
    if (shouldRewrite) request.url = "/index.html";
    next();
  });
}

/**
 * Supplies the same page-only fallback in local development and preview.
 *
 * @remarks
 * Deployment servers require their own equivalent configuration.
 *
 * @returns A Vite plugin that preserves API and asset request semantics.
 *
 */
export function pageHistoryFallback(): Plugin {
  return {
    name: "page-history-fallback",
    configureServer: installFallback,
    configurePreviewServer: installFallback,
  };
}
