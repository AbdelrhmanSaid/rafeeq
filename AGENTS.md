# Rafeeq

Rafeeq (rafeeq.me) is a Muslim companion app in Arabic: prayer times, Quran, azkar, qibla, radio, sebha and zakat. It is a Vue 3 + Vite PWA, and the same code ships as an Android app in a Capacitor shell (`android/`, app id `me.rafeeq.twa`).

Stack: Vue 3, Vite, Pinia, Vue Router, Bootstrap 5, Sass, Tabler icons and Vitest. Bun runs everything.

# Working

- Read the nearby code before changing anything, and follow how it already does things.
- Make the smallest change that does the task. Don't refactor, restyle or reformat what the task doesn't touch.
- When I ask a question or think out loud ("I guess", "maybe we should"), only answer. Don't change code until I say go.
- Never commit unless I tell you to. Commit on the current branch, `master` included; don't create branches and don't push.
- Write commit messages as short imperative summaries (`Add CI workflow to run the test suite and build`), one focused change per commit.
- Use Bun: `bun install`, `bun run dev` (serves `http://localhost:5173`), `bun run preview` for the built app.
- Run `bun run lint` and `bun run format` after changing code.
- Before a PR, run `bun run test:run` and `bun run build` too.
- A PR has a clear summary, the linked issue if there is one, screenshots or a recording for UI changes, and a note for PWA, public asset or configuration changes.
- Don't edit `dist`, `dist-app` or `node_modules`; they are generated.
- Don't commit secrets. Real values stay in local or deployment environment variables.

# Code

- App setup (`main.js`, router, stores, PWA config) goes in `src/app`, and layout components in `src/layout`.
- Feature code goes in `src/features/<feature>`, in the subfolders the other features use: `views`, `components`, `composables`, `data`, `lib`.
- Keep feature logic inside its feature folder. Move code to `src/shared` only when a second feature really uses it.
- Static data, fonts, icons and images go in `public`.
- Import from `src` through the `@/` alias.
- Name Vue components in PascalCase (`PrayerTimes.vue`), composables `use*` (`useAudioPlayer.js`) and specs `*.spec.js`.
- Let Prettier decide formatting: 2 spaces, LF, single quotes, no semicolons, trailing commas, 120 columns.
- Don't add a comment to explain new code. If it needs one, simplify the code.
- Write a comment only for a reason the code can't show (a browser quirk, a constraint, a unit), in one short line that would still be true if the history were lost.
- Never put in a comment what a change did, the bug it fixed, a number you measured, what was tried, or anything from a review or discussion. That goes in the commit message or the reply.

# Interface

- The app is Arabic, right to left and mobile first. Check UI changes at phone width (375x812) first, in light and dark.
- Change exactly what was asked. Don't add containers, backgrounds, icons or layouts I didn't ask for; suggest them in the reply instead.
- No outline buttons. Use `btn-primary` for the one main action on a screen, `btn-soft` for secondary actions and `btn-flat` for minor ones.
- Settings fields are rows with the label on one side and the value on the other (`src/shared/ui/SelectRow.vue`), not floating-label inputs.
- Rows in a list all look the same: one line, with extra detail inline in muted text. No list where only some rows have a second line.
- Loading, error, offline and empty states use the panels in `src/shared/ui` (`StatePanel`, `LoadingState`, `ErrorState`, `OfflineState`). No progress bar at the top of the page.
- Reuse the components in `src/shared/ui` and icons from `@tabler/icons-vue` before writing new ones.

# Tests

- Tests run on Vitest with `jsdom` and globals. A spec matches `src/**/*.spec.js` and sits beside the code it tests.
- Test composables, `lib` helpers and shared UI behavior.
- Add a regression test with a bug fix when the behavior can be isolated without a full browser.
- Run `bun run test:run` for the suite, and `bun run test:coverage` for larger changes.

# Android app

- The app's web layer is the same code built with `--mode native` into `dist-app`: no service worker and no downloads section. Branch on `isNativeApp` from `src/shared/utils/platform.js`.
- Where a Capacitor plugin is imported, check `import.meta.env.MODE === 'native'` inline, so the web build leaves the plugin out.
- Native startup code goes in `src/app/native`.
- To build the app, run `bun run build:app` (builds `dist-app` and copies it into `android/`), then `cd android && ./gradlew assembleDebug`. It needs JDK 21 and Android SDK 36.
- `bun run build` makes the web build in `dist` and the app's live update in `dist/app-update` (`scripts/build-app-update.js`).
- Web changes reach the app as a live update with each web deploy. Only native changes need a Play release, through the manual `Google Play internal testing` workflow.
- For a Play release, raise `versionCode` in `android/app/build.gradle`.
- When web code starts to need native code from a release (a new Capacitor plugin, say), also raise `MIN_NATIVE_VERSION` in `scripts/build-app-update.js` to that `versionCode`.
- The Mushaf fonts ship only in the APK.
