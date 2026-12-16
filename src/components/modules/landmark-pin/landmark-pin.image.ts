const SUMMARY_URL = 'https://en.wikipedia.org/api/rest_v1/page/summary/';
const IMAGE_WIDTH_PX = 960;

/** Looks up a picture for a Wikipedia article. Resolves to null when there is none or the request fails. */
export async function fetchLandmarkPicture(
  wikipediaTitle: string,
  signal: AbortSignal
): Promise<null | string> {
  try {
    const response = await fetch(`${SUMMARY_URL}${encodeURIComponent(wikipediaTitle)}`, { signal });
    if (!response.ok) return null;
    return pictureFrom(await response.json());
  } catch {
    return null;
  }
}

/** The summary endpoint's picture, if it has one. The response is outside data, so it is checked, not trusted. */
export function pictureFrom(data: unknown): null | string {
  if (typeof data !== 'object' || data === null) return null;
  const thumbnail = (data as { thumbnail?: unknown }).thumbnail;
  if (typeof thumbnail !== 'object' || thumbnail === null) return null;
  const source = (thumbnail as { source?: unknown }).source;
  if (typeof source !== 'string' || !/^https:\/\/(upload|thumb)\.wikimedia\.org\//.test(source)) {
    return null;
  }
  // Thumbnails come small; ask for a bigger one of the same picture.
  return source.replace(/\/\d+px-/, `/${IMAGE_WIDTH_PX}px-`);
}
