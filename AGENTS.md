# Repository Guidelines

## Project Structure & Module Organization
Rafeeq is a Vue 3 + Vite PWA. Application setup lives in `src/app` (`main.js`, router, stores, PWA config), shared layout components live in `src/layout`, and cross-feature utilities live in `src/shared`. Feature code is grouped under `src/features/<feature>` with common subfolders such as `views`, `components`, `composables`, `data`, and `lib`; follow that pattern for new features. Static data, fonts, icons, and images live in `public`. Build output in `dist` and `dist-app` and dependencies in `node_modules` are generated and should not be edited manually.

The Android app is a Capacitor shell in `android/` (app id `me.rafeeq.twa`). Its web layer is the same code built with `--mode native` (no service worker, no downloads section; `isNativeApp` in `src/shared/utils/platform.js`), and its startup code lives in `src/app/native`. Check `import.meta.env.MODE === 'native'` inline wherever a Capacitor plugin is imported, so the web build leaves it out.

## Build, Test, and Development Commands

- `bun install`: install dependencies.
- `bun run dev`: start the Vite dev server at `http://localhost:5173`.
- `bun run build`: create the production build in `dist`, plus the app's live update in `dist/app-update` (`scripts/build-app-update.js`).
- `bun run build:app`: build the app's web layer into `dist-app` and copy it into `android/`; then `cd android && ./gradlew assembleDebug` (JDK 21, Android SDK 36).
- `bun run preview`: serve the built app locally.
- `bun run lint`: run ESLint with automatic fixes.
- `bun run format`: format `src/` and `public/` with Prettier.
- `bun run test:run`: run the Vitest suite once.
- `bun run test:coverage`: run tests with V8 coverage.

## Coding Style & Naming Conventions
Use 2-space indentation, LF line endings, single quotes, no semicolons, trailing commas, and a 120-character Prettier print width. Prefer the `@/` alias for imports from `src`. Name Vue components in PascalCase (`PrayerTimes.vue`), composables with `use*` (`useAudioPlayer.js`), and specs as `*.spec.js`. Keep feature-specific logic inside its feature folder; move only genuinely reused code to `src/shared`.

Comments are rare. Write one only for a reason the code can't show (a browser quirk, a constraint, a unit), in one short line that would still be true if the history were lost. Never write what a change did, the bug it fixed, a number you measured, what was tried, or anything from a review or discussion; that goes in the commit message or the reply. Don't add a comment to explain new code; if it needs one, simplify the code.

## Testing Guidelines
Tests use Vitest with `jsdom`, globals enabled, and files matching `src/**/*.spec.js`. Place tests beside the code they exercise, especially for composables, `lib` helpers, and shared UI behavior. Add regression tests for bug fixes when the behavior can be isolated without a full browser. Run `bun run test:run` before opening a PR; use `bun run test:coverage` for larger changes.

## Commit & Pull Request Guidelines
Recent commits use short, imperative summaries such as `Add CI workflow to run the test suite and build` and `Fix prayer-icon regression + address review feedback`. Keep commits focused and descriptive. PRs should include a clear summary, linked issue when applicable, screenshots or screen recordings for UI changes, and notes for PWA, public asset, or configuration changes. Confirm relevant checks: lint, format, tests, and build.

## Android Releases
Web changes reach the app as live updates with each web deploy; only native changes need a Play release, through the manual `Google Play internal testing` workflow. For a release, raise `versionCode` in `android/app/build.gradle`. When web code starts to need native code from a release (a new Capacitor plugin, say), also raise `MIN_NATIVE_VERSION` in `scripts/build-app-update.js` to that `versionCode`. The Mushaf fonts ship only in the APK.

## Security & Configuration Tips
Do not commit secrets. keep real values in local or deployment environment variables.
