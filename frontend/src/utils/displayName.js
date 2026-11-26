/**
 * Works out a human name to greet someone by.
 *
 * AuthContext builds its user object from the profile endpoint and does not
 * carry `full_name`, so anything falling back to `username` renders the raw
 * handle — "Welcome back, ayesha.khan". This turns a handle into something
 * addressable, and returns an empty string when there is nothing usable so
 * callers can drop the name rather than greeting a blank.
 */

function titleCase(word) {
  if (!word) return "";
  return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
}

/** Full display name, e.g. "Ayesha Khan" from "ayesha.khan". */
export function displayName(user) {
  const full = (user?.full_name || "").trim();
  if (full) return full;

  const handle = (user?.username || "").trim();
  if (!handle) return "";

  // Handles separate words with . _ or -; emails are cut at the @.
  return handle
    .split("@")[0]
    .split(/[._-]+/)
    .filter(Boolean)
    .map(titleCase)
    .join(" ");
}

/** Just the first name, for greetings. Empty string if we can't tell. */
export function firstName(user) {
  const name = displayName(user);
  if (!name) return "";
  const first = name.split(/\s+/)[0];
  // A purely numeric or single-character handle isn't a name worth using.
  return first.length > 1 && /[a-z]/i.test(first) ? first : "";
}

export default displayName;
