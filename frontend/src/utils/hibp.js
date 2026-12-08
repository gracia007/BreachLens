/**
 * Privacy-safe breach check using k-anonymity - runs ENTIRELY in the browser.
 *
 * 1. SHA-1 hash the password with the Web Crypto API (built into every browser).
 * 2. Send only the first 5 hex characters to HaveIBeenPwned.
 * 3. HIBP returns ~800-1000 suffixes that share that prefix (plus fake padding rows).
 * 4. We look for our own 35-character suffix locally.
 *
 * Neither the password nor its full hash ever leaves this device, and the
 * BreachLens server isn't involved at all.
 */

const RANGE_URL = "https://api.pwnedpasswords.com/range/";

/** SHA-1 hash of a string, as uppercase hex (40 characters). */
export async function sha1Hex(text) {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest("SHA-1", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();
}

/**
 * Returns { count, prefix, suffixesReturned }.
 * count = how many times this password appears in breaches (0 = not found).
 */
export async function checkPwned(password) {
  const hash = await sha1Hex(password);
  const prefix = hash.slice(0, 5);
  const suffix = hash.slice(5);

  const response = await fetch(RANGE_URL + prefix, {
    headers: { "Add-Padding": "true" }, // hide the real response size
  });
  if (!response.ok) throw new Error(`HIBP returned ${response.status}`);
  const text = await response.text();

  let count = 0;
  let suffixesReturned = 0;
  for (const line of text.split("\n")) {
    const [lineSuffix, lineCount] = line.trim().split(":");
    if (!lineSuffix || Number(lineCount) === 0) continue; // skip padding rows
    suffixesReturned += 1;
    if (lineSuffix === suffix) count = Number(lineCount);
  }
  return { count, prefix, suffixesReturned };
}
