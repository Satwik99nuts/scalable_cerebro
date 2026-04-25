/**
 * Centralized API configuration.
 *
 * All REST endpoints go through the Next.js rewrite proxy at `/api/...`
 * which forwards to the FastAPI backend. This eliminates CORS issues.
 *
 * WebSocket connections still go directly to the backend because
 * Next.js rewrites only handle HTTP, not WebSocket upgrades.
 */

/** HTTP base — uses the Next.js proxy (same-origin, no CORS). */
export const API_BASE = "/api";

/** WebSocket base — direct to backend (must be cross-origin). */
const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || "http://127.0.0.1:8000";
export const WS_BASE = backendUrl.replace(/^http/, "ws");

/**
 * Safe fetch wrapper. Returns parsed JSON on success, or null if the
 * backend is unreachable / returns a non-JSON error (e.g. 500 HTML page).
 */
export async function safeFetch<T = unknown>(
  url: string,
  options?: RequestInit
): Promise<T | null> {
  try {
    const res = await fetch(url, options);
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      console.error(`[API ${res.status}] ${url}: ${text.slice(0, 200)}`);
      return null;
    }
    return (await res.json()) as T;
  } catch (err) {
    console.error(`[API fetch failed] ${url}:`, err);
    return null;
  }
}
