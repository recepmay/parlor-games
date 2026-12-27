<div align="center">

# Bentolino

**100 games, one table.**

Pocket games to play alone, against the computer, with friends on one device, or online in a room.
Free, on any phone, tablet or computer. An account is optional.

### [Play Bentolino](https://recepmay.github.io/bentolino/)

[![Deploy to GitHub Pages](https://github.com/recepmay/bentolino/actions/workflows/deploy.yml/badge.svg)](https://github.com/recepmay/bentolino/actions/workflows/deploy.yml)
![Next.js 16](https://img.shields.io/badge/Next.js-16-black)
![React 19](https://img.shields.io/badge/React-19-149eca)
![TypeScript, strict](https://img.shields.io/badge/TypeScript-strict-3178c6)

<img alt="The home page: today's three games, the search bar and the first games of the catalog" src="docs/images/home.png" width="800">

</div>

## Contents

- [What it is](#what-it-is)
- [Quick start](#quick-start)
- [How the code is organised](#how-the-code-is-organised)
- [How a game works](#how-a-game-works)
- [Adding a game](#adding-a-game)
- [How the bigger features work](#how-the-bigger-features-work)
- [Quality checks](#quality-checks)
- [Deployment](#deployment)
- [When something does not work](#when-something-does-not-work)
- [Rights](#rights)
- [Credits](#credits)

## What it is

|                       |                                                                                                                                                     |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| **100 games**         | Words, brain, reflex, world, trivia and mind games. From Four in a Row and Minesweeper to a map of the world and a track for a train.               |
| **Five ways to play** | Solo, versus the CPU, two players on one device, a party that takes turns, and online.                                                              |
| **Daily games**       | A word, a puzzle and a high score to chase. New every day and the same for everybody, with a streak that can forgive a missed day.                  |
| **Challenges**        | Send a friend a link with your score. They play exactly the same course.                                                                            |
| **Online rooms**      | Create a room, share the link, play. Or let Quick match find an opponent. Others can watch, and friends can chat.                                   |
| **Points and levels** | A win brings points: more for a longer game and more on a harder level. Points raise your player level.                                             |
| **Scoreboard**        | Your points in every category, beside those of friends who sent you their scorecard, and 21 achievements.                                           |
| **Continue**          | Close a puzzle or a board game halfway, and it goes on at the next visit. Moves can be taken back, and a finished board game can be looked back at. |
| **Play by link**      | Nine board games in your own time: the moves travel back and forth in a link.                                                                       |
| **Two at one device** | The names you type are used in every game, with a score over all games of the evening.                                                              |
| **Find a game**       | From every page, with the search button or Ctrl and K.                                                                                              |
| **Tournament**        | A knock-out bracket for three to eight people on one device.                                                                                        |
| **Statistics**        | Win rate, wins in a row, a calendar of what was played, and a page with the settings.                                                               |
| **Stars and records** | Up to three stars for each game. Everything is saved in the browser, and can go to another device with a code, or into a file.                      |
| **Works offline**     | Games that were opened before still work without internet. The site can be installed like an app.                                                   |
| **Six themes**        | Iris, Tide, Cocoa, Matcha, Peony and Cloud, each in dark and light, or following the device. Text has enough contrast in all of them.               |
| **For everybody**     | Playable with a keyboard, tested for accessibility, and calm for people who asked for less motion.                                                  |

<div align="center">
<img alt="A match of Four in a Row, with the round info and settings on the left and the board on the right" src="docs/images/game.png" width="800">
<br><br>
<img alt="Four phone screens: the home page, Train Tracks, Ball and Bricks and the page to play online" src="docs/images/phones.png" width="800">
<br><br>
<img alt="The home page in the six themes: Iris, Tide, Cocoa, Matcha, Peony and Cloud" src="docs/images/themes.png" width="800">
</div>

## Quick start

You need [Node.js](https://nodejs.org) 22 or newer.

```bash
git clone https://github.com/recepmay/bentolino.git
cd bentolino
npm install
npm run dev
```

Open <http://localhost:3000>. There is nothing to configure. Accounts are the only part that needs more, and the site works without them: see [`supabase/`](supabase/README.md).

| Command                                          | What it does                                                |
| ------------------------------------------------ | ----------------------------------------------------------- |
| `npm run dev`                                    | Starts the site for development                             |
| `npm run build`                                  | Builds the finished site into `out/`, and checks it         |
| `npm run preview`                                | Shows the finished site from `out/`, after a build          |
| `npm run lint`                                   | ESLint: code, accessibility, sorting, spacing, boundaries   |
| `npm run stylelint`                              | Stylelint for the SCSS                                      |
| `npm run check-types`                            | TypeScript, without building                                |
| `npm test`                                       | All tests, once                                             |
| `npm run test:watch` and `npm run test:coverage` | Tests while you work, and how much they cover               |
| `npm run test:e2e`                               | Plays every game in Chrome, after a build                   |
| `npm run format`                                 | Prettier                                                    |
| `npm run generate:data`                          | Rebuilds the word list, the countries and the map of Turkey |

## How the code is organised

Bentolino is one Next.js app that is exported as static files. Everything runs in the browser.

```
src/
├── app/                 Routes. Each page picks a template and gives it content
├── components/
│   ├── atoms/           The smallest pieces: icon, heading, score board, timer bar
│   ├── molecules/       A few atoms together: button, game tile, result panel
│   ├── organisms/       Whole sections: catalog, settings, room lobby, quiz races
│   ├── modules/         The games, one folder each
│   ├── templates/       Page layouts. `game-template` is the frame around every game
│   └── utilities/       Components without a look, such as the game loader
├── libraries/           Everything that is not a component
│   ├── constants/       The list of games, icons and levels
│   │   └── game-data/   Countries, landmarks, brands and word lists
│   ├── contexts/        Translations, and the slots a game can draw in
│   ├── getters/         The translator for server code
│   ├── hooks/           browser/ · game/ · online/ · progress/
│   └── utilities/       browser/ · catalog/ · data/ · game/ · online/ · progress/ · text/
├── locales/en/          Every text on the site, and the questions of the quiz games
├── styles/              Design tokens, mixins and the `rem()` function
└── types/               Types that several parts share
```

The same four groups come back in `hooks/` and `utilities/`:

- **game**: rules and tools that several games need, such as mazes, playing cards, clocks, random numbers and the CPU's search
- **online**: rooms, messages, matchmaking and chat
- **progress**: what a player has reached, such as records, stars, daily games and challenges
- **browser**: storage, sound, focus, the keyboard and offline support

### Which part may use which

```mermaid
flowchart TD
  app["app (routes)"] --> templates
  templates --> organisms
  organisms --> loader["utilities (game loader)"]
  loader -. "loads on demand" .-> games["modules (the games)"]
  games --> shared["organisms, molecules, atoms"]
  games --> libraries
  shared --> libraries
  libraries --> types
```

Two rules keep a hundred games manageable, and ESLint checks both:

1. **A game never uses another game.** What two games share moves to `libraries/` or to a shared component. Any game can be changed or deleted without breaking a different one.
2. **The libraries know nothing about components.** Rules can be tested without drawing anything.

## How a game works

A game is a folder with a component and its rules:

```
modules/kings/
├── kings.tsx              What you see, and what happens when you press something
├── kings.logic.ts         The rules. No React, so they are easy to test
├── kings.logic.test.ts
├── kings.test.tsx         Plays the game, and checks its accessibility
└── kings.module.scss
```

Every game gets the same props and gives back one thing, a result:

```tsx
function Kings({ difficulty, mode, onFinish, players, seed }: GameProps) {
  // ...
  onFinish({ outcome: 'win', summary: 'Solved in 1:23', shortResult: '1:23' });
}
```

`GameTemplate` does everything around it: the title, the settings, the result, the record, the stars and playing again. A game does not know about any of that. It can put things into the frame with three small components:

| Component        | Where it ends up                                  |
| ---------------- | ------------------------------------------------- |
| `<StatusLine>`   | Round info: whose turn it is, or what to do       |
| `<ScoreBoard>`   | The band across the top of the game               |
| `<SettingsSlot>` | With the settings, for example the size of a grid |

```mermaid
sequenceDiagram
  participant P as Player
  participant T as GameTemplate
  participant L as GameLoader
  participant G as Game
  P->>T: opens a game, picks a level
  T->>L: slug, level, mode, players, seed
  L->>G: downloads only this game
  P->>G: plays
  G->>T: onFinish(result)
  T->>P: result, record, stars, play again
```

A few useful building blocks:

- **Quiz games** are mostly data. `ChoiceRace` and `TypedRace` handle the rounds, the timer and the CPU.
- **Arcade games** use `ArcadeCanvas`, `useGameLoop` and `useArcadeRun` for drawing, timing and pausing.
- **Puzzles** use `usePuzzleResult` and `GridSizePicker`.
- **A `seed`** makes a run repeatable. The same number gives the same puzzle or course, which is what daily games, challenges and online score games are built on.

## Adding a game

1. Create `src/components/modules/<slug>/` with `<slug>.tsx`, `<slug>.logic.ts`, `<slug>.module.scss` and the tests. Add who plays it to `e2e/players/index.ts`.
2. Say how long it is in `src/libraries/constants/game-lengths.ts`, which decides what a win is worth, and add its icon to `GAME_ICONS` in `src/libraries/constants/icons.ts`.
3. Add its slug and its entry to `src/libraries/constants/games.ts`. Add it to `level-games.ts` as well if it has five levels.
4. Give it a loader in `src/components/utilities/game-loader/game-loader.tsx`.
5. Write its texts in `src/locales/en/ui.json`: title, tagline, rules and note under `games.<slug>`, and what appears during play under `play.<name>`.
6. Questions or word lists go in `src/locales/en/content/<slug>.json`. Import them only in the game itself, so that no other page downloads them.

The page, the catalog tile, the search, the collections, the share picture, the records and the stars follow by themselves. Run `npm test`: it tells you when a text, a loader or an entry is missing.

The detailed conventions are in [`instructions/`](instructions/).

## How the bigger features work

<details>
<summary><strong>Online rooms</strong></summary>
<br>

Rooms are peer to peer. The browser of the person who creates a room is the host, and the others connect to it with a six-character code. A public broker (PeerJS Cloud) only introduces them to each other.

- In **turn games** every move travels, and each device applies it with the same rules.
- In **score games** everybody plays the same course at the same time, and only the score travels.
- Whoever comes during a match, or is one too many for the game, **watches**. `lineUp` in `room-seats.ts` decides who plays next. A watcher has no side, so `localPlayer` is null. Games with a secret cannot be watched, see `online-games.ts`.
- After a refresh or a lost connection a player gets their seat back, and the match is played back to where it was.
- Every message is checked before it is used, because it comes from another device.

Some strict networks block direct connections. A relay (TURN) server solves that. Set it as a JSON list in the repository variable `ICE_SERVERS`, or locally in `NEXT_PUBLIC_ICE_SERVERS`.

`host-room.ts` is the side of the host and `join-room.ts` that of a guest. Both are in `libraries/utilities/online/`, beside the network and the checks. The rest is in `libraries/hooks/online/` and `components/organisms/room-*`. The message format is described in `types/room.ts`.

</details>

<details>
<summary><strong>Results on another device, and notifications</strong></summary>
<br>

Without an account, one device shows a code on `/settings/`, the other types it, and the results go straight across the same kind of connection that rooms use, see `results-transfer.ts`. Nothing is replaced before the person says yes.

Notifications are off until somebody switches them on. The page itself shows them, so Bentolino has to be open in the background, see `alerts.ts`.

</details>

<details>
<summary><strong>Daily games and challenges</strong></summary>
<br>

There is no server that picks the game of the day. The date alone decides the game and its seed, so every device comes to the same answer. A challenge link holds the game, the level, the seed and the score to beat.

Earlier days can be played from the calendar on `/daily/`. Those results are kept apart in `daily-archive.ts` and add no days in a row.

The code is in `libraries/utilities/progress/`.

</details>

<details>
<summary><strong>Going on with a game, and taking moves back</strong></summary>
<br>

The game template gives every game a `progress` to write to, see `saved-run.ts`. A puzzle uses `useRunStart` and `useKeepRun`. A board game uses `useBoardPosition`, which also remembers the moves for taking them back and for looking back at the end. With a `suggest` function it shows what the hard computer would have played. What comes back from storage has to look like a fresh position (`same-shape.ts`), or the game starts anew.

A win with a hint or a move taken back sets `isAssisted` in the result, and brings half the points and no star.

</details>

<details>
<summary><strong>Play by link</strong></summary>
<br>

All moves so far are in the link, see `link-match.ts`. To the game it is an ordinary online match: the moves are played back at the start. A game with something hidden cannot be played like this, because everybody can read a link.

</details>

<details>
<summary><strong>Points and the scoreboard</strong></summary>
<br>

A win is worth a base value times the level it was played on. The base value depends on how much there is to a game, which is set for every game in `libraries/constants/game-lengths.ts`.

| A win in      | Very easy | Easy | Medium | Hard | Very hard |
| ------------- | --------- | ---- | ------ | ---- | --------- |
| Games of luck | -         | 5    | 10     | 15   | -         |
| Quick games   | 5         | 10   | 20     | 30   | 40        |
| Longer games  | 10        | 20   | 40     | 60   | 80        |
| Big games     | -         | 30   | 60     | 90   | -         |

- A game without levels counts as Medium, and a win against somebody online as Hard.
- Where the size of the grid can be chosen, each bigger size adds a quarter.
- The daily games bring double points. A draw brings half, a loss nothing.
- Each game brings points five times a day, so that playing different games pays off.

There is no server, so friends compare by link: a scorecard holds a name and the points of each category, and is only added after a yes. It is meant for friends, because anybody could write such a link by hand.

The rules are in `libraries/utilities/progress/points.ts`, the scorecards in `scorecard.ts` and the achievements in `achievements.ts`.

</details>

<details>
<summary><strong>What is saved, and where</strong></summary>
<br>

Records, stars, streaks, favourites and names are kept in the `localStorage` of the browser, under keys that start with `bentolino:`. What is read back is always checked first, and the site works when storage is blocked. The results page can export, import and delete everything.

</details>

<details>
<summary><strong>Accounts</strong></summary>
<br>

Optional, and off until a [Supabase](https://supabase.com) project is connected: [`supabase/README.md`](supabase/README.md) says how, and `supabase/migrations/` has the tables and the rules about who may see what. People sign in with a password, a link in an email or Google. They have a profile with a name, a picture and a photo they cut out themselves, and can change or delete everything.

- `libraries/utilities/account/` has all of it. `account-state.ts` knows who is signed in, `account-actions.ts` is everything somebody can do, and `account-profile.ts` is the only file that knows the tables
- The code of Supabase is only downloaded by people who sign in
- Results are saved on the device first. `play-data-sync.ts` brings them and those in the account together: it compares both with what they last agreed on, and `merge-play-data.ts` has a rule for each kind of result, so wins on two devices are added up and nothing is counted twice
- Only the owner can see a photo. Others see the name and the picture. It is drawn anew before it is sent, so the place where it was taken does not go along
- Signing out takes the results off the device

Forms that go to the service use `service-form` and `form-field`. They keep a password out of the address when somebody is faster than the page, and `isBusy` on a button keeps the focus where it is. After signing in, people go back to the page they came from, see `return-place.ts`.

The tests use the real library with a stand-in for the service, `libraries/utilities/testing/account-service.ts`.

</details>

<details>
<summary><strong>Visitor statistics</strong></summary>
<br>

`libraries/utilities/browser/statistics.ts` counts opened pages and finished games with [GoatCounter](https://www.goatcounter.com), without cookies and without a script of somebody else. It never sends what is behind the `?` of an address, because names, room codes and scores are there. Nothing is counted on your own computer, for people who switched it off in the settings, or when the browser asks not to be followed.

It is off until `STATISTICS_CODE` in `libraries/constants/statistics.ts` holds the code of a GoatCounter site. The switch in the settings and the text on the About page follow by themselves.

</details>

<details>
<summary><strong>Offline</strong></summary>
<br>

`npm run build` writes `out/service-worker.js` from `scripts/service-worker.js`, with a list of the built files. The first visit saves the frame of the site, and each game is saved when it is opened. There is no worker during development, because saved files would hide your changes.

</details>

<details>
<summary><strong>Being found, and links that look good</strong></summary>
<br>

Every game has a title, a description and data for search engines, see `page-metadata.ts` and `structured-data.ts` in `libraries/utilities/catalog/`. `/collections/` has a page for each kind of game, such as two-player games, from `libraries/constants/collections.ts`.

`npm run build` ends with four scripts. `build-share-images.mjs` draws the picture that a link to a game shows in a chat, from the tiles on the finished home page. `build-notices.mjs` writes the notices that the licences of others ask for, and stops at a licence it does not know. `build-offline-worker.mjs` makes the site work offline. `check-build.mjs` stops the build when a link leads nowhere, when a page has no title, heading or description of its own, or when a page asks for too much code.

</details>

<details>
<summary><strong>Texts and languages</strong></summary>
<br>

No component contains a sentence. Components read their texts with `useT()`, and the keys are typed, so a wrong key does not compile. Tests find missing and unused texts. To add a language, add a folder beside `src/locales/en/` and register it in `src/libraries/constants/dictionaries.ts`.

</details>

<details>
<summary><strong>Design</strong></summary>
<br>

Colours, spaces and sizes are CSS variables. `styles/themes/palettes/` holds six palettes, each with a dark and a light side, and `semantic.scss` gives each colour a purpose. The attributes `data-palette` and `data-theme` on `<html>` choose between them, see `theme.ts`. A test checks the contrast of every palette. Sizes go through the `rem()` function, so that the site grows with the text size of the browser.

</details>

## Quality checks

| When           | What runs                                                                                   |
| -------------- | ------------------------------------------------------------------------------------------- |
| On each commit | ESLint, Stylelint and Prettier, on the files you changed                                    |
| On each push   | ESLint, Stylelint, TypeScript and all tests                                                 |
| On GitHub      | The same again, and the end-to-end tests. The site is only published when everything passes |

There are more than 3,100 unit and component tests, which cover about 95% of the lines. Rules are tested without a browser. Every game and shared component is also checked for accessibility with [axe](https://github.com/dequelabs/axe-core).

The more than 500 end-to-end tests in [`e2e/`](e2e) use the finished site in Chrome, on a desktop and on a phone. They play every game to its end, start it in every mode, play every online game with two people in a room, and check the accounts, the settings, the daily games, the tournament and playing without internet. Run `npm run build` first and then `npm run test:e2e`. GitHub records every test (`--trace=on` does the same here), which can bring out faults that a plain run does not show. It uses the Chrome on your computer. The tests of accounts are left out unless the site was built with `NEXT_PUBLIC_SUPABASE_URL=https://accounts.example` and any key.

ESLint also looks after the layout of the code: natural sorting, an empty line between neighbouring JSX elements, and one around blocks and before a `return`. `npm run lint -- --fix` sets all of that right for you.

## Deployment

Every push to `main` is checked, built and published to GitHub Pages by [`deploy.yml`](.github/workflows/deploy.yml). It takes a few minutes. A red run in the **Actions** tab leaves the previous version online.

In **Settings → Pages**, **Source** is set to **GitHub Actions**. The workflow can also be started by hand with **Run workflow**.

| Variable                                                              | Set by              | Purpose                                                           |
| --------------------------------------------------------------------- | ------------------- | ----------------------------------------------------------------- |
| `NEXT_PUBLIC_BASE_PATH`                                               | The deploy workflow | The folder the site lives in, `/<repository name>`. Empty locally |
| `NEXT_PUBLIC_SITE_ORIGIN`                                             | The deploy workflow | The full address, for link previews                               |
| `NEXT_PUBLIC_ICE_SERVERS`                                             | You, optional       | STUN and TURN servers for online play                             |
| `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | You, optional       | Accounts, see [`supabase/README.md`](supabase/README.md)          |
| `NEXT_PUBLIC_CONTACT_ADDRESS`                                         | You, with accounts  | Where people can write about their privacy                        |

All of these end up in the browser, so never put a secret in them.

## When something does not work

| What you see                              | What to do                                                                                       |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------ |
| The live site still shows the old version | Look at the **Actions** tab. When it is green, refresh with Ctrl+F5                              |
| Two people cannot connect online          | Try another network. Strict ones need a relay, see [online rooms](#how-the-bigger-features-work) |
| A commit is refused                       | Read the first error. `npm run lint -- --fix` and `npm run format` solve most                    |
| A test complains about an orphaned label  | A text in `ui.json` is no longer used. Remove it                                                 |

## Rights

© 2026 recepmay. All rights reserved. This is not an open source project: the name, code, texts, pictures and design may not be copied, changed or used elsewhere without written permission. See [LICENSE](LICENSE).

Work of others keeps its own licence. The build writes all notices to `out/third-party/notices.txt`, and the About page links to them. The list of countries is available under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/).

Names, pictures, sounds and data that are added have to follow [`instructions/11-legal.md`](instructions/11-legal.md).

## Credits

Built with [Next.js](https://nextjs.org), [React](https://react.dev), [PeerJS](https://peerjs.com), [Supabase](https://supabase.com), [D3](https://d3js.org), [Lucide](https://lucide.dev) icons and the typefaces Bricolage Grotesque and Instrument Sans.

Data: [world-countries](https://github.com/mledoze/countries), [Natural Earth](https://www.naturalearthdata.com) through [world-atlas](https://github.com/topojson/world-atlas), [country-flag-icons](https://gitlab.com/catamphetamine/country-flag-icons), [turkey-map-react](https://www.npmjs.com/package/turkey-map-react), the public domain word list ENABLE by Alan Beale and M. Cooper, and SCOWL by Kevin Atkinson. The photos in Landmark Pin come from Wikimedia Commons while you play, with their maker and licence.
