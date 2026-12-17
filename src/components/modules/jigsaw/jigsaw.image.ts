/** The size of the picture, in drawing units. */
export const PICTURE_SIZE = 600;

const SKIES: readonly (readonly [string, string])[] = [
  ['#7ec8ff', '#e6f6ff'],
  ['#ffb36b', '#ffe7c2'],
  ['#9b8cff', '#f2d9ff'],
  ['#5fd0c0', '#e0fff6'],
];
const HILLS: readonly (readonly [string, string])[] = [
  ['#3f9b5a', '#2f7d48'],
  ['#6aa84f', '#4a8a3a'],
  ['#c98a4b', '#a56a35'],
  ['#4f8fb3', '#3b7394'],
];
const HOUSE_COLOURS = ['#e5384f', '#f4c430', '#2f64e6', '#ffffff', '#8e44ad'];

const pickFrom = <T>(items: readonly T[], random: () => number): T =>
  items[Math.floor(random() * items.length)] as T;
const round = (value: number): string => value.toFixed(1);

/**
 * A picture drawn on the spot: sky, sun, hills, a village and trees. It is full of details in
 * every part of it, so each jigsaw piece is different from the rest. Different seeds give
 * different pictures. Nothing is loaded from the internet.
 */
export function generatePicture(random: () => number): string {
  const [skyTop, skyBottom] = pickFrom(SKIES, random);
  const [hillFar, hillNear] = pickFrom(HILLS, random);
  const parts: string[] = [];
  parts.push(
    `<defs><linearGradient id="sky" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${skyTop}"/><stop offset="1" stop-color="${skyBottom}"/></linearGradient></defs>`,
    `<rect width="${PICTURE_SIZE}" height="${PICTURE_SIZE}" fill="url(#sky)"/>`
  );
  parts.push(
    `<circle cx="${round(80 + random() * 440)}" cy="${round(70 + random() * 90)}" r="${round(36 + random() * 20)}" fill="#fff3a8" stroke="#ffd54a" stroke-width="6"/>`
  );
  for (let cloud = 0; cloud < 4; cloud++) {
    const horizontal = 40 + random() * 460;
    const vertical = 40 + random() * 160;
    parts.push(
      `<ellipse cx="${round(horizontal)}" cy="${round(vertical)}" rx="${round(40 + random() * 30)}" ry="${round(14 + random() * 8)}" fill="#fff" opacity="0.85"/>`
    );
  }
  parts.push(
    ridge(PICTURE_SIZE * 0.5, 70, hillFar, random),
    ridge(PICTURE_SIZE * 0.66, 55, hillNear, random)
  );
  for (let house = 0; house < 4; house++) {
    const left = 30 + house * 135 + random() * 30;
    const base = 400 + random() * 60;
    const width = 60 + random() * 30;
    const height = 45 + random() * 25;
    const colour = pickFrom(HOUSE_COLOURS, random);
    parts.push(
      `<rect x="${round(left)}" y="${round(base - height)}" width="${round(width)}" height="${round(height)}" fill="${colour}" stroke="#333" stroke-width="3"/>`,
      `<polygon points="${round(left - 6)},${round(base - height)} ${round(left + width / 2)},${round(base - height - 34)} ${round(left + width + 6)},${round(base - height)}" fill="#7a3b2e" stroke="#333" stroke-width="3"/>`,
      `<rect x="${round(left + width / 2 - 8)}" y="${round(base - 26)}" width="16" height="26" fill="#4a2c1d"/>`
    );
  }
  for (let tree = 0; tree < 9; tree++) {
    const centre = 20 + random() * 560;
    const base = 470 + random() * 110;
    const size = 18 + random() * 16;
    parts.push(
      `<rect x="${round(centre - 4)}" y="${round(base)}" width="8" height="${round(size)}" fill="#6b4226"/>`,
      `<circle cx="${round(centre)}" cy="${round(base - 6)}" r="${round(size)}" fill="#2e8b57" stroke="#1d5e3a" stroke-width="3"/>`
    );
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${PICTURE_SIZE} ${PICTURE_SIZE}" width="${PICTURE_SIZE}" height="${PICTURE_SIZE}">${parts.join('')}</svg>`;
}

/** A wavy hill that fills the picture from its top edge down. */
function ridge(top: number, wave: number, colour: string, random: () => number): string {
  const points: string[] = [`0,${PICTURE_SIZE}`];
  const steps = 8;
  for (let step = 0; step <= steps; step++) {
    points.push(`${round((step / steps) * PICTURE_SIZE)},${round(top + (random() - 0.5) * wave)}`);
  }
  points.push(`${PICTURE_SIZE},${PICTURE_SIZE}`);
  return `<polygon points="${points.join(' ')}" fill="${colour}"/>`;
}

/** The picture as a value for a CSS `url()`, ready to use as a background. */
export const pictureUrl = (svg: string): string =>
  `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
