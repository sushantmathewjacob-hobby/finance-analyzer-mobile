/**
 * API configuration — points to Render in production, local Mac as fallback.
 *
 * To override (e.g. for a dev build): set EXPO_PUBLIC_API_URL env var.
 */

export const RENDER_URL = 'https://leger-pdf-api.onrender.com';
export const LOCAL_URL = 'http://10.0.0.80:3001';

// Use env var if set, otherwise Render (which auto-falls-back to local only if
// you explicitly change RENDER_URL → LOCAL_URL during local-only dev)
export const PDF_PARSE_ENDPOINT =
    `${process.env.EXPO_PUBLIC_API_URL ?? RENDER_URL}/api/parse-pdf`;
