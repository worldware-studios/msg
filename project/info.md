# Project Info

This file captures the facts an agent needs before executing the development
process in `project/process.md`. Keep it accurate — the process depends on it.

## Overview

- **Name:** `@worldware/msg`
- **Description:** Message localization tooling.
- **Repository:** `worldware-studios/msg` (`git@github.com:worldware-studios/msg.git`)
- **Default branch:** `main`
- **Issue tracker:** https://github.com/worldware-studios/msg/issues
- **License:** MIT

## Prerequisites

Check these before starting the process; every GitHub step depends on them.

- **Node.js:** the version in `.nvmrc` (`nvm use`). nvm loads only in
  interactive shells, so an agent's shell may not have `node`, `npm` or `npx`
  on its `PATH`. If so, load nvm before each command:
  `. "$NVM_DIR/nvm.sh" && nvm use` (`NVM_DIR` defaults to `~/.nvm`).
- **GitHub CLI:** `gh` installed and logged in (`gh auth login`) as an account
  that can create issues and push to the repository. Verify with
  `gh auth status`.
- **Git credentials:** if `origin` uses HTTPS, run `gh auth setup-git` once so
  `git push` authenticates through `gh`.

## Tech stack

- **Language:** TypeScript (strict mode, `noUncheckedIndexedAccess`, target ES2020, module NodeNext).
- **Runtime:** Node.js + npm.
- **Test runner:** [Vitest](https://vitest.dev) with `@vitest/coverage-v8`.
- **Bundler:** [tsup](https://tsup.egoist.dev) (config in `tsup.config.ts`).
- **Key dependencies:** `messageformat`, `pseudo-localization`.

## Repository structure

```
src/
  index.ts                 # Public entry point (defines the API surface)
  classes/
    index.ts               # Barrel export for classes
    MsgProject/            # MsgProject class
    MsgResource/           # MsgResource class
    MsgMessage/            # MsgMessage class
    MsgInterface/          # MsgInterface class
  lib/                     # Utility/helper functions (create as needed)
  tests/                   # Vitest specs, named *.test.ts
dist/                      # Build output (generated, not committed)
coverage/                  # Coverage output (generated, not committed)
docs/                      # Generated API docs (created by the docs step)
project/                   # Process, rules, and info for the dev workflow
```

Notes:
- Classes live in `src/classes/<Name>/<Name>.ts` and are re-exported from
  `src/classes/index.ts`, which is surfaced through `src/index.ts`.
- `src/lib/` may not exist yet; create it the first time a utility is needed.

## Commands

| Purpose            | Command               |
| ------------------ | --------------------- |
| Install deps       | `npm install`         |
| Run tests once     | `npm test`            |
| Watch tests        | `npm run test:watch`  |
| Coverage report    | `npm run coverage`    |
| Build              | `npm run build`       |
| Type-check + tests | `npx tsc --noEmit`    |
| API docs           | `npm run docs`        |

`npm run docs` runs `typedoc src/index.ts` (a dev dependency) and writes the
generated site to the git-ignored `docs/` folder; regenerate it on demand
rather than committing it.

## Working in a separate worktree

Use a worktree when this checkout holds someone else's work (see "Shared
checkouts" in `project/process.md`). Run these from the existing checkout,
which stays untouched. `<dir>` is a new directory outside it.

```sh
git fetch origin

# New branch
git worktree add --no-track -b msg-42 <dir> origin/main
# Or an existing branch that isn't checked out anywhere else
git worktree add <dir> msg-42

cd <dir> && npm ci
```

- `--no-track` stops the new branch tracking `main`. Push it the first time with
  `git push -u origin msg-42`.
- Each worktree needs its own `npm ci`, because `node_modules` isn't shared.
- Files open in the user's editor belong to the original checkout, so point the
  user to the PR to review changes.

When the work is pushed, run `git worktree remove <dir>` from the original
checkout. Git refuses if the worktree has uncommitted changes or untracked
files; look at them instead of forcing it. The branch itself is kept.

## Checking downstream compatibility

Process step 2.4 asks you to prototype against downstream repos (msg-cli,
msg-react, msg-examples). To type-check one against your local build without
touching its files or `node_modules`:

1. Run `npm run build` here so `dist/` matches your change.
2. In a scratch directory outside both repos, write a `tsconfig.json` that
   extends the downstream repo's config (see the table below) and maps the
   package to your build. For msg-react:

   ```jsonc
   {
     "extends": "<downstream>/tsconfig.typetest.json",
     "compilerOptions": {
       "rootDir": "/",
       "incremental": false,
       "paths": { "@worldware/msg": ["<this repo>/dist/index.d.ts"] }
     },
     "include": ["<downstream>/src/**/*", "./probe.ts"],
     "exclude": ["<downstream>/dist", "<downstream>/node_modules"]
   }
   ```

   `rootDir` must contain every included file, so widen it when the scratch
   directory is outside the downstream repo. `incremental: false` stops `tsc`
   writing a `.tsbuildinfo` file. A `probe.ts` that calls the new or changed
   API (with `// @ts-expect-error` for calls that should fail) is optional.
3. From the downstream repo, run `npx tsc -p <scratch>/tsconfig.json --noEmit`.
   Add `--listFiles` once to confirm `@worldware/msg` resolves to your `dist/`
   and not to the installed version.

| Repo         | Extend                   | Also needed |
| ------------ | ------------------------ | ----------- |
| msg-cli      | `tsconfig.test.json`     | Nothing. Its `tsconfig.json` reports false `import.meta` errors in tests. |
| msg-react    | `tsconfig.typetest.json` | Nothing. This config includes the type tests. |
| msg-examples | `tsconfig.json`          | Add `next-env.d.ts` and `.next/types/**/*.ts` to `include`; run its build first if `.next/types` is missing. Repeat its `paths` aliases with absolute paths, because `paths` replaces the inherited ones. |

Type-checking doesn't show runtime changes, and **msg-react's tests don't
either**: they use mock messages and need `@worldware/msg` only for types, so
they pass whatever changes here. If runtime behavior changes, find how the
downstream repo calls the changed API, then make the same calls against
`dist/index.mjs` in a scratch script. Before trusting any downstream test run,
confirm that it loads your build.

## Continuous integration

- `.github/workflows/ci.yml` runs on every pull request and push to `main`,
  executing the Definition-of-done checks (`npx tsc --noEmit`, `npm test`,
  `npm run build`). PRs must be green here before review.
- `.github/workflows/verify-and-release.yml` runs on every version change,
  and publishes a new package to npm.