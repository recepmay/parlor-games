import { isObject } from '@/libraries/utilities/data/type-guards';

const SUMMARY_URL = 'https://en.wikipedia.org/api/rest_v1/page/summary/';
const COMMONS_URL = 'https://commons.wikimedia.org/';
const IMAGE_WIDTH_PX = 960;
const LONGEST_MAKER = 60;

/**
 * Pictures in this folder may be used by everybody who names the maker and the licence. Wikipedia
 * also has pictures of its own, in other folders, which are only allowed inside Wikipedia itself.
 */
const FREE_PICTURE = /^https:\/\/(?:upload|thumb)\.wikimedia\.org\/wikipedia\/commons\//;

export interface LandmarkPicture {
  /** Who made it and under which licence, or null while that is not known. */
  credit: null | PictureCredit;
  /** The page about the picture, which holds everything there is to know about its rights. */
  filePage: string;
  source: string;
}

export interface PictureCredit {
  licence: string;
  maker: string;
}

/** The maker and the licence, from the answer of Wikimedia Commons. It is outside data, so it is checked. */
export function creditFrom(data: unknown): null | PictureCredit {
  const pages = isObject(data) && isObject(data.query) ? data.query.pages : null;
  const [page] = isObject(pages) ? Object.values(pages) : [];
  const [details] = isObject(page) && Array.isArray(page.imageinfo) ? page.imageinfo : [];
  const facts = isObject(details) ? details.extmetadata : null;
  if (!isObject(facts)) return null;
  const maker = textOf(facts.Artist).slice(0, LONGEST_MAKER);
  const licence = textOf(facts.LicenseShortName);

  return maker && licence ? { licence, maker } : null;
}

/** Looks up a picture for a Wikipedia article. Resolves to null when there is none or the request fails. */
export async function fetchLandmarkPicture(
  wikipediaTitle: string,
  signal: AbortSignal
): Promise<LandmarkPicture | null> {
  const source = pictureFrom(
    await fetchJson(`${SUMMARY_URL}${encodeURIComponent(wikipediaTitle)}`, signal)
  );

  if (!source) return null;
  const fileName = fileNameOf(source);

  const query = new URLSearchParams({
    action: 'query',
    format: 'json',
    iiextmetadatafilter: 'Artist|LicenseShortName',
    iiprop: 'extmetadata',
    origin: '*',
    prop: 'imageinfo',
    titles: `File:${fileName}`,
  });

  return {
    credit: creditFrom(await fetchJson(`${COMMONS_URL}w/api.php?${query}`, signal)),
    filePage: `${COMMONS_URL}wiki/File:${encodeURIComponent(fileName)}`,
    source,
  };
}

/** The summary endpoint's picture, if it has one that may be shown here. */
export function pictureFrom(data: unknown): null | string {
  const thumbnail = isObject(data) ? data.thumbnail : null;
  const source = isObject(thumbnail) ? thumbnail.source : null;
  if (typeof source !== 'string' || !FREE_PICTURE.test(source)) return null;

  // Thumbnails come small; ask for a bigger one of the same picture.
  return source.replace(/\/\d+px-/, `/${IMAGE_WIDTH_PX}px-`);
}

async function fetchJson(address: string, signal: AbortSignal): Promise<unknown> {
  try {
    const response = await fetch(address, { signal });

    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
}

/** `…/commons/thumb/a/ab/Name.jpg/960px-Name.jpg` and `…/commons/a/ab/Name.jpg` both hold `Name.jpg`. */
function fileNameOf(source: string): string {
  const [, name = ''] = source.match(/\/commons\/(?:thumb\/)?\w\/\w\w\/([^/?]+)/) ?? [];

  return decodeURIComponent(name);
}

/** The words of a value that can hold links and other markup. The markup itself is never shown. */
function textOf(fact: unknown): string {
  const value = isObject(fact) ? fact.value : null;
  if (typeof value !== 'string') return '';
  const { body } = new DOMParser().parseFromString(value, 'text/html');

  return (body.textContent ?? '').replace(/\s+/g, ' ').trim();
}
