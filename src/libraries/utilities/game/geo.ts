const EARTH_RADIUS_KM = 6371;

export interface GeoPoint {
  lat: number;
  lng: number;
}

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
const toDegrees = (radians: number) => (radians * 180) / Math.PI;

/** The point reached by travelling `distanceKm` from `start` along a great circle at `bearingRadians`. */
export function destinationPoint(
  start: GeoPoint,
  distanceKm: number,
  bearingRadians: number
): GeoPoint {
  const angularDistance = distanceKm / EARTH_RADIUS_KM;
  const startLat = toRadians(start.lat);
  const startLng = toRadians(start.lng);

  const lat = Math.asin(
    Math.sin(startLat) * Math.cos(angularDistance) +
      Math.cos(startLat) * Math.sin(angularDistance) * Math.cos(bearingRadians)
  );

  const lng =
    startLng +
    Math.atan2(
      Math.sin(bearingRadians) * Math.sin(angularDistance) * Math.cos(startLat),
      Math.cos(angularDistance) - Math.sin(startLat) * Math.sin(lat)
    );

  // Wrap the longitude back into -180..180.
  return { lat: toDegrees(lat), lng: ((toDegrees(lng) + 540) % 360) - 180 };
}

/** Great-circle distance between two points, in kilometres. */
export function haversineKm(first: GeoPoint, second: GeoPoint): number {
  const deltaLat = toRadians(second.lat - first.lat);
  const deltaLng = toRadians(second.lng - first.lng);

  const chord =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(toRadians(first.lat)) * Math.cos(toRadians(second.lat)) * Math.sin(deltaLng / 2) ** 2;

  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(chord)));
}
