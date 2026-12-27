import type { Locator, Page } from '@playwright/test';

import type { GameSlug } from '@/libraries/constants/games';
import type { Level, PlayMode } from '@/types/game';

import { randomFromSeed } from '@/libraries/utilities/game/seeded-random';

/** Every run is dealt the same way, so that a test that fails today also fails tomorrow. */
const SEED = 2026;
const CLICK_TIMEOUT = 8_000;
const STAGE = 'section[data-keeps-colours]';
const RESULT = 'section[aria-live="polite"][tabindex]';

/** Buttons that somebody who only wants to play leaves alone. */
const ASIDE =
  /take back|pause|restart|sound|clear|undo|reset|erase|notes|new (picture|maze|game)|mode|how to|show|give up|^back|tutorial|leave|flag|quit/i;

export interface TableChoices {
  difficulty?: Level;
  mode?: PlayMode;
}

/** A named button in the game that can be pressed. */
interface GameButton {
  element: Locator;
  name: string;
}

/** A field that is there takes text at once. Waiting longer would only be for one that has gone. */
const SOON = { timeout: 1000 };

/**
 * A game that is open in the browser, and the hands of the person who plays it. Time only passes
 * when the test says so, which makes a game of a minute take a second.
 */
export class Table {
  readonly clock: 'own' | 'real';
  readonly page: Page;
  readonly random: () => number = randomFromSeed(SEED);
  readonly result: Locator;
  readonly slug: GameSlug;
  readonly stage: Locator;

  /** `clock` is `real` in an online match, where two browsers wait for each other. */
  constructor(page: Page, slug: GameSlug, clock: 'own' | 'real' = 'own') {
    this.clock = clock;
    this.page = page;
    this.slug = slug;
    this.stage = page.locator(STAGE).first();
    this.result = page.locator(RESULT);
  }

  async advance(milliseconds: number) {
    if (this.clock === 'real') {
      await this.page.waitForTimeout(Math.min(milliseconds, 400));

      return;
    }

    await this.page.clock.runFor(milliseconds);

    // React draws in a message of its own. On a busy machine a test would otherwise look too early.
    await this.page.evaluate(
      () =>
        new Promise<void>((resolve) => {
          const { port1, port2 } = new MessageChannel();
          port1.onmessage = () => resolve();
          port2.postMessage(null);
        })
    );
  }

  /** Everything that can be pressed and belongs to playing. */
  async buttons(): Promise<GameButton[]> {
    const all = this.stage.locator('button:not([disabled]):not([aria-disabled="true"])');

    const names = await all.evaluateAll((elements) =>
      elements.map((element) => {
        const isShown = (element as HTMLElement).offsetParent !== null;

        return isShown ? (element.getAttribute('aria-label') ?? element.textContent ?? '') : '';
      })
    );

    return names
      .map((name, position) => ({ element: all.nth(position), name: name.trim() }))
      .filter(({ name }) => name !== '' && !ASIDE.test(name));
  }

  chance(share: number): boolean {
    return this.random() < share;
  }

  async click(element: Locator) {
    await element.click({ force: true, timeout: CLICK_TIMEOUT }).catch(async (error: Error) => {
      // The page can still be scrolling to the button, and then there is nothing under the mouse.
      if (!error.message.includes('outside of the viewport')) throw error;
      await element.dispatchEvent('click');
    });
  }

  async isOver(): Promise<boolean> {
    return (await this.result.count()) > 0;
  }

  /** The names of the buttons that match, also of those that cannot be pressed now. */
  async labels(pattern: RegExp): Promise<string[]> {
    const names = await this.stage
      .locator('button')
      .evaluateAll((elements) =>
        elements.map((element) =>
          (element.getAttribute('aria-label') ?? element.textContent ?? '').trim()
        )
      );

    return names.filter((name) => pattern.test(name));
  }

  async open({ difficulty, mode }: TableChoices = {}) {
    await this.page.clock.install({ time: new Date('2026-12-25T10:00:00') });

    await this.page.addInitScript(
      ({ preference, seed, slug }) => {
        // The same generator as `seeded-random.ts`, so that a player can work out what was dealt.
        const source = window as unknown as { dealFrom: (next: number) => void };
        let current = seed;

        source.dealFrom = (next) => {
          current = next;
        };

        Math.random = () => {
          current = (current + 0x6d2b79f5) >>> 0;
          let mixed = Math.imul(current ^ (current >>> 15), current | 1);
          mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);

          return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
        };

        if (!localStorage.getItem(`bentolino:preference:${slug}`)) {
          localStorage.setItem(`bentolino:preference:${slug}`, JSON.stringify(preference));
        }

        localStorage.setItem('bentolino:symbol-snap:tutorial-seen', 'yes');
      },
      { preference: { difficulty, mode }, seed: SEED, slug: this.slug }
    );

    await this.page.goto(`/games/${this.slug}/`);
    await this.sitDown();
  }

  /** On a phone the settings beside the game are folded away. */
  async openSettings() {
    const fold = this.page.getByRole('button', { expanded: false, name: /^Settings/ });
    if (await fold.isVisible()) await fold.click();
  }

  /** From now on time only passes with `advance`. Before that it also runs by itself. */
  async pause() {
    const now = await this.page.evaluate(() => Date.now());
    await this.page.clock.pauseAt(now + 1_000);
  }

  pick<Item>(items: readonly Item[]): Item {
    return items[Math.floor(this.random() * items.length)] as Item;
  }

  /** Presses the first button with this name. Tells whether there was one that could be pressed. */
  async press(name: RegExp): Promise<boolean> {
    const button = this.stage.getByRole('button', { name }).first();
    if ((await button.count()) === 0 || !(await button.isEnabled())) return false;
    await this.click(button);

    return true;
  }

  async pressKey(key: string) {
    await this.page.keyboard.press(key);
  }

  /** Waits until the game itself has been loaded, which comes after the page around it. */
  async sitDown() {
    await this.stage.waitFor();
    await this.stage.getByText('Loading the game').waitFor({ state: 'detached' });
    await this.advance(500);
  }

  /** Lets the game deal from this number on, see `random.ts`. */
  async stackTheDeck(seed: number) {
    await this.page.evaluate(
      (next) => (window as unknown as { dealFrom: (seed: number) => void }).dealFrom(next),
      seed
    );
  }

  async text(): Promise<string> {
    return this.stage.innerText();
  }

  /** Fills in the text field of the game and sends it. Tells whether there was one. */
  async type(text: string): Promise<boolean> {
    const field = this.stage
      .locator('input:not([disabled]):not([type="range"]):not([type="checkbox"])')
      .first();

    if ((await field.count()) === 0 || !(await field.isVisible())) return false;

    try {
      // A field for numbers takes nothing else.
      const isForNumbers = (await field.getAttribute('type', SOON)) === 'number';
      const number = String(Number(text) || Math.ceil(this.random() * 20));
      await field.fill(isForNumbers ? number : text, SOON);
    } catch {
      // Time was up while the answer was on its way.
      return false;
    }

    // Some games go on at the last letter, and then the field is gone.
    await this.pressKey('Enter');

    return true;
  }
}
