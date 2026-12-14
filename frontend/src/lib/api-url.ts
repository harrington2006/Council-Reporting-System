/** Build an API URL for browser and Electron builds.
 * In the browser, Vite proxies relative /api URLs during development.
 * Electron exposes the local FastAPI origin through its isolated preload.
 */
export function apiUrl(path: string): string {
  const baseUrl = window.civiclens?.apiBaseUrl ?? "";
  return `${baseUrl}${path.startsWith("/") ? path : `/${path}`}`;
}
