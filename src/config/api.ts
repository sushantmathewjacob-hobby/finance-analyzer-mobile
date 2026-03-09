/**
 * Central API configuration — smart fallback.
 *
 * Priority order at runtime:
 *  1. EXPO_PUBLIC_API_URL env var (EAS build or .env)
 *  2. Render cloud URL (tried first at runtime)
 *  3. Local Mac server (fallback if Render is unreachable)
 *
 * No code changes needed when Render goes live.
 */

export const RENDER_URL = 'https://leger-pdf-api.onrender.com';
export const LOCAL_URL = 'http://10.0.0.80:3001';

/** Tries Render first; falls back to local Mac if Render is down/not yet deployed. */
export async function getWorkingParsEndpoint(): Promise<string> {
    if (process.env.EXPO_PUBLIC_API_URL) {
        return `${process.env.EXPO_PUBLIC_API_URL}/api/parse-pdf`;
    }
    try {
        const res = await fetch(`${RENDER_URL}/health`, { signal: AbortSignal.timeout(4000) });
        if (res.ok) return `${RENDER_URL}/api/parse-pdf`;
    } catch { /* Render not reachable — fall through */ }
    return `${LOCAL_URL}/api/parse-pdf`;
}
