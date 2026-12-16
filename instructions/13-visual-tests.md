# Visual Tests

## Context

Shared components are used by every brand, so a change for one page can break the look of another. Unit tests don't catch that, and checking every story by hand doesn't scale. Visual tests take a screenshot of every Storybook story and compare it with a committed baseline.

## Decision

Visual tests run with Playwright against the static Storybook build, inside the Playwright Docker image so font rendering matches on every machine. Baselines are committed per app in `apps/[app-name]/visual-tests/__snapshots__/`.

Currently set up for: `bravotours`.

### Running Before Each Push

The pre-push hook runs the visual tests for the stories affected by the pushed changes, after lint, types and unit tests. **A failure blocks the push.** The hook is installed for everyone by `npm install`.

Requirements:

- Docker running: Docker Desktop on Windows and macOS, or Colima on macOS (`brew install colima docker && colima start --cpu 4 --memory 8`)
- The pushed commit is checked out and has no uncommitted changes in `apps/`, `packages/` or `package.json`. The hook builds the working tree, so it would otherwise test code that isn't pushed. Commit or stash them first
- Push one branch at a time: refs other than the checked out branch are skipped with a warning

```bash
SKIP_VISUAL_TESTS=1 git push # emergencies only, skips the visual tests but not the other checks
```

How the stories are selected:

| Change                                                                 | Stories tested                                       |
| ---------------------------------------------------------------------- | ---------------------------------------------------- |
| A component, its styles or a hook                                      | Stories importing it                                 |
| A `*.mock.ts` file                                                     | Stories importing its hook, or the mock (e.g. stubs) |
| A baseline screenshot                                                  | That story                                           |
| Dependencies, Storybook or Playwright config, Sass partials, `public/` | All stories                                          |
| A deleted file in `packages/` or the app (e.g. a brand override)       | All stories                                          |
| Docs, pipelines, tests, other apps                                     | None (nothing is built)                              |

When the code is the same as in the last run on your machine, and only baselines changed, the stories that already passed against their current baseline are skipped. After a failed push, updating the baselines and pushing again only tests the failed stories and the ones whose baseline changed. `test-visual:all` always tests every story.

### When a Test Fails

The report, with the expected, actual and diff images, opens in your browser. The hook also prints the command to open it again:

```bash
npx playwright show-report apps/bravotours/visual-tests/playwright-report
```

- ✅ **Unintended change:** fix the code and push again
- ✅ **Intended change:** update the baselines (below), commit them and push again
- ✅ **Story never renders the same twice:** make it stable, or exclude it with `tags: ['!visual']` and a comment explaining why

### Running Manually and Updating Baselines

From the repository root. These compare your working tree, including uncommitted changes, with the branch it started from:

```bash
npm run test-visual          # test the affected stories
npm run test-visual:update   # write new baselines for the affected stories
npm run test-visual:all      # test every story (combine with -- --update to rewrite all baselines)
```

- ✅ Always create baselines with these scripts, they render inside the Playwright Docker image
- ❌ Don't create baselines with Playwright directly on your machine, fonts render differently per operating system

### Writing Stable Stories

The tests fix the date, disable CSS animations, pause videos on their first frame and replace external images with placeholders. Stories still need to:

- ✅ Render the same data on every run (no `Math.random()`, no current date from outside the story)
- ✅ Get their data from stubs or the MSW mocks, not from external APIs
- ❌ Don't depend on hover, scroll position or timers to show the relevant state

## Consequences

**Positive:**

- Visual regressions are caught before review, across every story using the changed code
- Selecting the affected stories keeps most runs to a few minutes

**Negative:**

- Baselines add binary files to the repository
- Intended visual changes need a baseline update in Docker
- Each app needs its own setup and baselines
- Pushes take longer when stories are affected (Storybook build of one to two minutes, plus a few seconds per story), and require Docker
