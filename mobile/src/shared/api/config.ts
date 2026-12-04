/**
 * Famora backend API base URL.
 * Production (Render): https://famora-backend-x6ut.onrender.com
 * Local Wi-Fi LAN:     http://192.168.100.37:8080
 */
export const API_BASE_URL = 'https://famora-backend-x6ut.onrender.com';

/**
 * Google sign-in: the OAuth "Web application" client ID. The Google SDK asks for an ID token issued for it,
 * and the backend accepts only tokens with this audience (its GOOGLE_WEB_CLIENT_ID). A client ID is public
 * (it ships inside every app), unlike a client secret, which Famora never uses.
 */
export const GOOGLE_WEB_CLIENT_ID = '934459874749-n3vov2oa4lsc7tskn15q0t847dkna8tm.apps.googleusercontent.com';

export const WS_URL = API_BASE_URL.replace(/^http/, 'ws') + '/ws';

/** Give up on a request after this long (allows Render free-tier cold start); the UI shows a retry. */
export const REQUEST_TIMEOUT_MS = 45_000;
