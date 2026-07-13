// Client-side geocoding for the public shop directory's "Find shops near me"
// action — deliberately on-demand only (no server-side geocoding pipeline,
// no stored coordinates), per the explicit choice to keep this a lazy,
// zero-new-schema pass rather than a real location feature.

const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';

// In-memory only — cleared on reload. Avoids re-geocoding the same address
// repeatedly within a session (Nominatim's free endpoint asks for at most
// ~1 request/second and a descriptive User-Agent/Referer, which the browser
// supplies automatically).
const geocodeCache = new Map();

export function getCurrentPosition() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation is not available in this browser.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => resolve({ lat: position.coords.latitude, lng: position.coords.longitude }),
      (error) => reject(error),
      { timeout: 10_000 }
    );
  });
}

export async function geocodeAddress(address) {
  if (geocodeCache.has(address)) return geocodeCache.get(address);

  const url = `${NOMINATIM_URL}?format=json&limit=1&q=${encodeURIComponent(address)}`;
  const response = await fetch(url, { headers: { Accept: 'application/json' } });
  const results = await response.json();
  const result = results?.[0] ? { lat: Number(results[0].lat), lng: Number(results[0].lon) } : null;

  geocodeCache.set(address, result);
  return result;
}

function toRadians(degrees) {
  return (degrees * Math.PI) / 180;
}

export function haversineDistanceKm(a, b) {
  const EARTH_RADIUS_KM = 6371;
  const dLat = toRadians(b.lat - a.lat);
  const dLng = toRadians(b.lng - a.lng);
  const lat1 = toRadians(a.lat);
  const lat2 = toRadians(b.lat);

  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Geocodes a list of { id, address } sequentially with a small delay between
// requests (Nominatim usage-policy friendly for the handful of shops a
// directory realistically lists), skipping anything already cached or
// missing an address. Returns a Map of id -> { lat, lng } | null.
export async function geocodeAll(items, delayMs = 1100) {
  const results = new Map();
  for (const item of items) {
    if (!item.address) {
      results.set(item.id, null);
      continue;
    }
    const wasCached = geocodeCache.has(item.address);
    // eslint-disable-next-line no-await-in-loop
    const coords = await geocodeAddress(item.address);
    results.set(item.id, coords);
    if (!wasCached) {
      // eslint-disable-next-line no-await-in-loop
      await sleep(delayMs);
    }
  }
  return results;
}
