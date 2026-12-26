import classNames from 'classnames';

import type { Look } from '../hangman.look';

import { type BodyPart } from '../hangman.logic';
import styles from './hangman-figure.module.scss';

export interface HangmanFigureProps {
  /** The parts to draw. The caller passes the whole figure once the word is saved. */
  drawn: readonly BodyPart[];
  label: string;
  look: Look;
  /** How many wrong guesses so far; the mouth turns worried near the end. */
  missCount: number;
  outcome: 'lost' | 'playing' | 'won';
}

const WORRIED_AFTER_MISSES = 4;

type Mouth = 'flat' | 'grin' | 'smile' | 'worried';

const MOUTHS: readonly Mouth[] = ['smile', 'worried', 'flat', 'grin'];

const MOUTH_PATHS: Record<Mouth, string> = {
  flat: 'M93 82 L107 82',
  grin: 'M89 76 Q100 92 111 76 Z',
  smile: 'M92 77 Q100 85 108 77',
  worried: 'M93 83 Q100 77 107 83',
};

const EYE_CENTERS = [90, 110] as const;

function mouthFor(outcome: HangmanFigureProps['outcome'], missCount: number): Mouth {
  if (outcome === 'lost') return 'flat';
  if (outcome === 'won') return 'grin';

  return missCount >= WORRIED_AFTER_MISSES ? 'worried' : 'smile';
}

/** Where along each arm and leg a short sleeve or a pair of shorts ends, as a share of the limb. */
const SLEEVE_END = { left: { x: 79.6, y: 123.6 }, right: { x: 120.4, y: 123.6 } } as const;
const SHORTS_END = { left: { x: 90.2, y: 174 }, right: { x: 109.8, y: 174 } } as const;

/** Where the curls of curly hair sit around the head. */
const CURL_CENTERS = [
  { centerX: 79, centerY: 52 },
  { centerX: 90, centerY: 44 },
  { centerX: 100, centerY: 41 },
  { centerX: 110, centerY: 44 },
  { centerX: 121, centerY: 52 },
  { centerX: 77, centerY: 65 },
  { centerX: 123, centerY: 65 },
] as const;

const BRIEFS = 'M81 137 L119 137 L119 146 Q112 160 100 163 Q88 160 81 146 Z';
const BIKINI_BOTTOM = 'M82 138 L118 138 L100 161 Z';

const LEFT_ARM = 'M86 110 L70 144';
const RIGHT_ARM = 'M114 110 L130 144';
const LEFT_LEG = 'M92 146 L88 208';
const RIGHT_LEG = 'M108 146 L112 208';

function arm(look: Look, side: 'left' | 'right', isDrawn: boolean) {
  if (!isDrawn) return null;
  const isLeft = side === 'left';
  const sleeveEnd = SLEEVE_END[side];
  const hasLongSleeve = look.top === 'longSleeve';
  const hasShortSleeve = look.top === 'tshirt';

  return (
    <g className={isLeft ? styles.armLeft : styles.armRight}>
      <path
        className={classNames(styles.part, hasLongSleeve ? styles.sleeve : styles.bareArm)}
        d={isLeft ? LEFT_ARM : RIGHT_ARM}
        pathLength={1}
        stroke={hasLongSleeve ? look.topColor : look.skinTone}
      />

      {hasShortSleeve && (
        <path
          className={classNames(styles.part, styles.sleeve)}
          d={`M${isLeft ? '86' : '114'} 110 L${sleeveEnd.x} ${sleeveEnd.y}`}
          pathLength={1}
          stroke={look.topColor}
        />
      )}

      <circle
        className={styles.hand}
        cx={isLeft ? 69 : 131}
        cy="147"
        fill={look.skinTone}
        r="6.5"
      />
    </g>
  );
}

/** Swimwear, briefs and skirts are drawn over the arms and legs, so an arm never cuts into them. */
function clothingDetails(look: Look) {
  return (
    <>
      {look.top === 'bikini' && (
        <g className={styles.pop} fill={look.topColor} stroke={look.topColor}>
          <path d="M85 106 Q93 98 99 110 Q92 120 85 113 Z M115 106 Q107 98 101 110 Q108 120 115 113 Z" />

          <path className={styles.string} d="M99 109 L101 109 M90 102 L93 93 M110 102 L107 93" />
        </g>
      )}

      {look.bottom === 'skirt' && (
        <path
          className={styles.pop}
          d="M82 138 L118 138 L127 178 L73 178 Z"
          fill={look.bottomColor}
        />
      )}

      {look.bottom === 'underwear' && (
        <path className={styles.pop} d={BRIEFS} fill={look.bottomColor} />
      )}

      {look.bottom === 'bikini' && (
        <path className={styles.pop} d={BIKINI_BOTTOM} fill={look.bottomColor} />
      )}
    </>
  );
}

function face(look: Look, outcome: HangmanFigureProps['outcome'], missCount: number) {
  const isLost = outcome === 'lost';
  const showsPupils = !isLost && look.glasses !== 'sunglasses';
  const activeMouth = mouthFor(outcome, missCount);

  return (
    <>
      {EYE_CENTERS.map((centerX) => (
        <g key={centerX}>
          <circle
            className={classNames(styles.eye, showsPupils && styles.eyeVisible)}
            cx={centerX}
            cy="67"
            r="2.6"
          />

          <path
            className={classNames(styles.crossEye, isLost && styles.crossEyeVisible)}
            d={`M${centerX - 4} 63 l8 8 m0 -8 l-8 8`}
          />
        </g>
      ))}

      {MOUTHS.map((mouth) => (
        <path
          className={classNames(
            mouth === 'grin' ? styles.grin : styles.face,
            styles.mouth,
            mouth === activeMouth && styles.mouthVisible
          )}
          d={MOUTH_PATHS[mouth]}
          key={mouth}
        />
      ))}
    </>
  );
}

function facialHair(look: Look) {
  if (look.facialHair === 'beard') {
    return (
      <path
        d="M79 66 Q80 96 100 98 Q120 96 121 66 Q112 88 100 88 Q88 88 79 66 Z"
        fill={look.hairColor}
      />
    );
  }

  if (look.facialHair === 'moustache') {
    return <path d="M88 74 Q100 69 112 74 Q100 78 88 74 Z" fill={look.hairColor} />;
  }

  return null;
}

function glasses(look: Look, isLost: boolean) {
  if (look.glasses === 'none') return null;
  const isSunglasses = look.glasses === 'sunglasses';
  const lensClass = classNames(styles.lens, isSunglasses && !isLost && styles.lensDark);

  const frame =
    look.glasses === 'square' ? (
      <>
        <rect className={lensClass} height="13" rx="3" width="15" x="82.5" y="60.5" />

        <rect className={lensClass} height="13" rx="3" width="15" x="102.5" y="60.5" />
      </>
    ) : (
      <>
        <circle className={lensClass} cx="90" cy="67" r="7" />

        <circle className={lensClass} cx="110" cy="67" r="7" />
      </>
    );

  return (
    <>
      {frame}

      <path className={styles.bridge} d="M97 67 L103 67" />
    </>
  );
}

/** Hair that sits behind the head: long and bobbed hair falling past the face, and curls around it. */
function hairBehind(look: Look) {
  const { hairColor, hairstyle } = look;

  if (hairstyle === 'long') {
    return (
      <path
        d="M74 62 Q72 36 100 36 Q128 36 126 62 L129 106 Q114 110 100 106 Q86 110 71 106 Z"
        fill={hairColor}
      />
    );
  }

  if (hairstyle === 'bob') {
    return (
      <path d="M74 62 Q72 36 100 36 Q128 36 126 62 L127 88 Q100 94 73 88 Z" fill={hairColor} />
    );
  }

  if (hairstyle === 'afro') {
    return <circle cx="100" cy="54" fill={hairColor} r="35" />;
  }

  if (hairstyle === 'ponytail') {
    return (
      <ellipse cx="130" cy="78" fill={hairColor} rx="8" ry="18" transform="rotate(-22 130 78)" />
    );
  }

  if (hairstyle === 'pigtails') {
    return (
      <g fill={hairColor}>
        <ellipse cx="73" cy="86" rx="9" ry="17" transform="rotate(12 73 86)" />

        <ellipse cx="127" cy="86" rx="9" ry="17" transform="rotate(-12 127 86)" />
      </g>
    );
  }

  if (hairstyle === 'curly') {
    return (
      <g fill={hairColor}>
        {CURL_CENTERS.map(({ centerX, centerY }) => (
          <circle cx={centerX} cy={centerY} key={`${centerX}-${centerY}`} r="9" />
        ))}
      </g>
    );
  }

  return null;
}

/** Hair in front of the head: a fringe for most styles, a bun on top, or tufts for an older bald head. */
function hairFront(look: Look) {
  const { age, hairColor, hairstyle } = look;

  if (hairstyle === 'bald') {
    if (age !== 'old') return null;

    return (
      <g fill={hairColor}>
        <ellipse cx="77" cy="63" rx="4.5" ry="7" />

        <ellipse cx="123" cy="63" rx="4.5" ry="7" />
      </g>
    );
  }

  if (hairstyle === 'mohawk') {
    return <path d="M93 52 L95 26 L100 38 L105 24 L107 52 Z" fill={hairColor} />;
  }

  if (hairstyle === 'spiky') {
    return (
      <path
        d="M76 58 L78 38 L88 48 L93 30 L102 46 L110 30 L114 48 L122 38 L124 58 Q114 48 100 50 Q86 48 76 58 Z"
        fill={hairColor}
      />
    );
  }

  return (
    <>
      {hairstyle === 'pigtails' && (
        <g fill={look.accentColor}>
          <circle cx="75" cy="72" r="4" />

          <circle cx="125" cy="72" r="4" />
        </g>
      )}

      {hairstyle === 'bun' && <circle cx="100" cy="33" fill={hairColor} r="9" />}

      <path
        d="M76 64 Q74 38 100 38 Q126 38 124 64 Q114 50 100 52 Q86 50 76 64 Z"
        fill={hairColor}
      />
    </>
  );
}

function HangmanFigure({ drawn, label, look, missCount, outcome }: HangmanFigureProps) {
  const isLost = outcome === 'lost';

  return (
    <svg
      aria-label={label}
      className={classNames(styles.svg, outcome === 'won' && styles.won, isLost && styles.lost)}
      role="img"
      viewBox="-42 -22 284 272"
    >
      <ellipse className={styles.shadow} cx="100" cy="228" rx="76" ry="9" />

      <ellipse className={styles.ground} cx="100" cy="222" rx="82" ry="10" />

      <g className={styles.gallows}>
        <ellipse className={styles.shadow} cx="-12" cy="227" rx="22" ry="6" />

        <ellipse className={styles.ground} cx="-12" cy="222" rx="26" ry="8" />

        <path className={styles.timber} d="M-12 220 L-12 -14 L100 -14 M-12 30 L30 -14" />

        <path className={styles.rope} d="M100 -14 L100 24" />
      </g>

      <g className={styles.hero}>
        {drawn.includes('head') && <g className={styles.head}>{hairBehind(look)}</g>}

        {leg(look, 'left', drawn.includes('leftLeg'))}

        {leg(look, 'right', drawn.includes('rightLeg'))}

        {drawn.includes('body') && torso(look)}

        {arm(look, 'left', drawn.includes('leftArm'))}

        {arm(look, 'right', drawn.includes('rightArm'))}

        {drawn.includes('body') && clothingDetails(look)}

        {drawn.includes('head') && (
          <g className={styles.head}>
            {neckwear(look)}

            <circle className={styles.skin} cx="100" cy="66" fill={look.skinTone} r="23" />

            {look.age === 'old' && (
              <path
                className={styles.wrinkles}
                d="M80 65 L76 63 M80 70 L76 72 M120 65 L124 63 M120 70 L124 72"
              />
            )}

            {hairFront(look)}

            {headwear(look)}

            {facialHair(look)}

            {glasses(look, isLost)}

            {face(look, outcome, missCount)}
          </g>
        )}
      </g>
    </svg>
  );
}

function headwear(look: Look) {
  if (look.headwear === 'cap') {
    return (
      <g fill={look.accentColor} stroke={look.accentColor}>
        <path d="M77 57 Q78 38 100 38 Q122 38 123 57 Z" />

        <path className={styles.brim} d="M104 57 L134 57" />
      </g>
    );
  }

  if (look.headwear === 'headband') {
    return <path className={styles.headband} d="M77 53 Q100 44 123 53" stroke={look.accentColor} />;
  }

  return null;
}

function leg(look: Look, side: 'left' | 'right', isDrawn: boolean) {
  if (!isDrawn) return null;
  const isLeft = side === 'left';
  const path = isLeft ? LEFT_LEG : RIGHT_LEG;
  const shortsEnd = SHORTS_END[side];
  const isTrousers = look.bottom === 'trousers';

  return (
    <g className={isLeft ? styles.legLeft : styles.legRight}>
      <path
        className={classNames(styles.part, styles.trousers)}
        d={path}
        pathLength={1}
        stroke={isTrousers ? look.bottomColor : look.skinTone}
      />

      {look.bottom === 'shorts' && (
        <path
          className={classNames(styles.part, styles.shorts)}
          d={`M${isLeft ? '92' : '108'} 146 L${shortsEnd.x} ${shortsEnd.y}`}
          pathLength={1}
          stroke={look.bottomColor}
        />
      )}

      <ellipse
        className={styles.shoe}
        cx={isLeft ? 84 : 116}
        cy="213"
        fill={look.shoeColor}
        rx="12"
        ry="6"
      />
    </g>
  );
}

function neckwear(look: Look) {
  if (look.neckwear === 'scarf') {
    return <rect fill={look.accentColor} height="12" rx="6" width="40" x="80" y="87" />;
  }

  if (look.neckwear === 'bowTie') {
    return (
      <g fill={look.accentColor}>
        <path d="M100 94 L88 87 L88 101 Z M100 94 L112 87 L112 101 Z" />

        <circle cx="100" cy="94" r="3.4" />
      </g>
    );
  }

  return null;
}

function torso(look: Look) {
  const hasShirt = look.top === 'longSleeve' || look.top === 'tank' || look.top === 'tshirt';

  return (
    <rect
      className={styles.pop}
      fill={hasShirt ? look.topColor : look.skinTone}
      height="56"
      rx="15"
      width="38"
      x="81"
      y="94"
    />
  );
}

HangmanFigure.displayName = 'HangmanFigure';

export default HangmanFigure;
