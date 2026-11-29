/**
 * Inactivity tracking for the signed-in session.
 *
 * The time of the user's last real interaction (mouse, keyboard, scroll,
 * touch) is kept in localStorage, so it is:
 *   - shared by every open tab: activity in one tab keeps the others alive;
 *   - kept when the browser is closed: reopening after the limit has passed
 *     signs the user out instead of silently restoring the session.
 *
 * Background traffic such as the presence heartbeat deliberately does NOT
 * count as activity; only the user's own input does.
 */

/** Sign out after this long without any user interaction. */
export const IDLE_TIMEOUT_MS = 2 * 60 * 60 * 1000; // 2 hours

/** Human-readable form of IDLE_TIMEOUT_MS for messages. */
export const IDLE_TIMEOUT_LABEL = '2 hours';

const LAST_ACTIVITY_KEY = 'last_activity';

// Writing localStorage on every mousemove would be wasteful; once every 30 s
// is far finer than a 2-hour limit needs.
const WRITE_THROTTLE_MS = 30 * 1000;

let lastWrite = 0;

function readStorage(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; // storage blocked (private mode, disabled site data)
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* storage blocked — tracking simply degrades to per-tab memory */
  }
}

/** Timestamp (ms) of the last recorded activity, or null if none recorded. */
export function getLastActivity() {
  const raw = readStorage(LAST_ACTIVITY_KEY);
  const value = raw ? Number(raw) : NaN;
  return Number.isFinite(value) ? value : null;
}

/**
 * Records that the user is active now. Throttled unless `force` is true
 * (used at login, where the timestamp must be written immediately).
 */
export function markActivity(force = false) {
  const now = Date.now();
  if (!force && now - lastWrite < WRITE_THROTTLE_MS) return;
  lastWrite = now;
  writeStorage(LAST_ACTIVITY_KEY, String(now));
}

/** True when activity was recorded and it is older than the idle limit. */
export function isIdleExpired() {
  const last = getLastActivity();
  return last !== null && Date.now() - last > IDLE_TIMEOUT_MS;
}

/** Forgets the activity timestamp (on logout). */
export function clearActivity() {
  lastWrite = 0;
  try {
    localStorage.removeItem(LAST_ACTIVITY_KEY);
  } catch {
    /* ignore */
  }
}

/** DOM events that count as the user being present. */
export const ACTIVITY_EVENTS = ['mousemove', 'mousedown', 'keydown', 'scroll', 'wheel', 'touchstart'];
