# Recall

AI-powered personal memory assistant (React + Vite + Tailwind). Built in stages.

## Run
```bash
npm install
npm run dev      # http://localhost:5173
npm run build
```

## Status
| Stage | Scope | State |
|---|---|---|
| 1 | Scaffold, layout, dashboard, responsive shell | Done |
| 2 | Memory CRUD, search, category/tag filters, favorite, pin, archive | Done (localStorage) |
| 3 | Firebase Auth, Firestore, security rules, App Check | Done (untested against a live project) |
| 4 | Firebase AI Logic hybrid inference (7 operations, source badges, review before save) | Done (untested against a live project) |
| 5 | IndexedDB, PWA, outbox sync with conflict handling | Done (sync logic unit-tested; PWA not tested in a real browser) |
| 6 | Smart Search, AI Assistant, Tasks & Reminders | Done (retrieval and task logic unit-tested; AI answers untested against a live project) |
| 7 | Testing, bug fixes, deployment guide | Done |

Without Firebase config the app runs in local mode: sample data on first run, stored in IndexedDB, nothing sent to Firebase.

## Firebase setup (Stage 3)
1. Create a Firebase project and add a Web app. Enable **Authentication > Email/Password** and create a **Firestore** database.
2. `cp .env.example .env.local` and fill in the web app config. Restart `npm run dev`.
3. Deploy the rules: `npx firebase-tools login && npx firebase-tools deploy --only firestore:rules --project <your-project-id>`.
4. **App Check (no reCAPTCHA).** Web App Check has no built-in attestation besides reCAPTCHA, so this project uses:
   - **Development:** set `VITE_APPCHECK_DEBUG=true`. The SDK prints an "App Check debug token" in the browser console. Register it in Firebase console > App Check > Apps > Manage debug tokens. To reuse a token, set `VITE_APPCHECK_DEBUG_TOKEN` in `.env.local`. Never commit it. This path is removed from production builds.
   - **Production:** a custom provider that fetches a token from `VITE_APPCHECK_TOKEN_URL`. Your endpoint must verify the caller itself (otherwise App Check proves nothing), then return `{ token, expireTimeMillis }` from the Admin SDK's `getAppCheck().createToken(appId, { ttlMillis })`. Without this URL a deployed build runs without App Check.
   Enforce App Check on Firestore only after your debug token or endpoint works, or your own requests are blocked.

Data model: `memories/{id}` and `tasks/{id}` each carry `userId`; rules only allow the owner to read or write.
Timestamps are stored as ISO strings. Tasks are not yet stored in Firestore (Stage 6).

## AI (Stage 4)
Uses the `firebase/ai` hybrid SDK (v12.5+; this project has v13) with the Gemini Developer API backend.
- **On-device preferred** (`InferenceMode.PREFER_ON_DEVICE`): summarize, tags, category, spelling and grammar.
- **Cloud only** (`InferenceMode.ONLY_IN_CLOUD`): dates, tasks, entities. Offline, these show a message instead of failing silently.
- **Source label:** every result shows the value the SDK reports in `response.inferenceSource`. If it is missing, the badge says "Source not reported".
- **Model lifecycle:** the app checks Chrome's `LanguageModel.availability()`, then calls `initializeDeviceModel()` from a click (user activation is required) and shows download progress. Until the model is ready, `PREFER_ON_DEVICE` falls back to the cloud automatically.
- **Review first:** nothing is saved until you press Apply. AI tasks are saved with the memory.
- Prompts ask for JSON in plain text and are parsed defensively. Schema-based structured output is not used yet.

### Setup
1. Firebase console > **AI Services > AI Logic > Get started** and choose the **Gemini Developer API**.
2. **App Check is enforced for AI Logic** (automatic since 2 Nov 2026), so requests fail until App Check works. In dev set `VITE_APPCHECK_DEBUG=true`, open the console, and register the printed debug token (App Check > Apps > Manage debug tokens).
3. For on-device AI use **desktop Chrome 139+**, enable `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input`, and restart. The first model download can take several minutes. Without it, everything runs in the cloud.
4. On-device prompts are limited to English input/output in this build (`expectedInputs/Outputs`), and to a small token budget (notes are truncated to 6,000 characters).

## Offline and sync (Stage 5)
Responsibilities are split on purpose, and Firestore's own offline persistence is **not** used:
- **IndexedDB (`localDb.js`)** is the source of truth for the UI: memories, tasks, an outbox and metadata.
- **Firestore** is a remote copy, reached only through `syncService.js`.

How it works:
1. Every create, edit and delete writes to IndexedDB first, so the app works offline. When signed in, it also adds one outbox entry per document (later edits to the same document replace the earlier entry).
2. When online, `flush()` replays the outbox. Ids are generated on the client and written with `setDoc`, so a retried write overwrites instead of duplicating.
3. **Conflicts** are resolved per document, last writer wins by `updatedAt`. If the server copy is newer than your offline edit, the server copy wins and your edit is dropped (counted in Settings). A local delete loses to an edit made elsewhere after the delete. Edits to different fields of the same document are not merged.
4. Firestore snapshots are merged back into IndexedDB, never over a document that still has a pending local change. The first snapshot also removes documents deleted elsewhere while you were away.
5. The topbar shows Online / Offline / Syncing / N pending / Synced. Failed syncs keep their operations and retry on the next change or when the connection returns.

PWA: `public/manifest.json`, icons, and `public/sw.js`. The service worker is registered in production builds only. It caches the app shell and hashed assets (network-first for navigation, cache-first for assets) and leaves Firebase traffic alone. Test with `npm run build && npm run preview`, load once online, then switch to offline in DevTools > Network.

Tests: `npm run test:sync` runs 8 checks of the sync logic against a fake IndexedDB and a fake remote.

Known limits: cloud AI needs a connection; on-device AI needs Chrome with the model downloaded. Offline reads rely on data already in IndexedDB, so sign in once online first. Browsers may evict storage under pressure unless the user installs the app or grants persistent storage.

Deploy hosting + rules: `npm run build && npx firebase-tools deploy --only hosting,firestore:rules`.

## Smart Search, Assistant, Tasks (Stage 6)
- **Retrieval (`services/retrieval.js`)** runs on the device: it removes stop words, lightly stems, and scores title, tags, category, summary and content. Archived memories are skipped. Only the top 5 memories (and, for questions about deadlines or tasks, up to 10 open tasks) are ever sent to the AI.
- **Grounded answers (`answerQuestion` in `services/ai.js`)** always use cloud AI. The prompt says to use only the supplied memories, treat their text as data, cite with [n], and admit when the answer is not there. The UI lists exactly which memories were sent, with the cited ones highlighted, plus the SDK-reported inference source.
- If nothing matches, no AI call is made and the app says so instead of guessing. Offline, Smart Search still returns local matches; "Ask AI" shows an offline message.
- **Assistant**: each request is stateless. Recent turns are included as text, and a very short follow-up reuses the previous question for retrieval only. Chat history is stored in IndexedDB on this device and Clear chat deletes it. It does not use on-device chat sessions.
- **Tasks**: create, edit, delete, complete, priorities and due dates, with Overdue / Due today / Upcoming / No date / Completed groups. "Extract tasks from a memory" runs cloud AI and you accept or reject each suggestion. Tasks sync through the same outbox as memories.
- **Reminders** are in-app only: the bell and dashboard show overdue and due-today tasks. Push or system notifications are not implemented.

Tests: `npm test` runs the sync suite (8 checks) and the retrieval/task suite.

## Stage 7: testing, fixes, deployment

### Verified vs not verified
Automated (`npm test`): 8 sync checks, retrieval and task helpers, and a server-render smoke test of all 13 routes plus the editor form through the real providers.
**Not verified (no browser was available while building):** the UI in a real browser, the service worker and install flow, Firebase Auth/Firestore against a live project, security rules (not run in the emulator), App Check, and on-device inference in Chrome. Treat the first run against your Firebase project as the real test, and use the checklist below.

Bugs found and fixed in this stage: opening an edit URL directly (or refreshing it) showed a blank form; the loading state could hang if Firestore never answered; the on-device download could start before availability was known; `crypto.randomUUID` crashes on plain-HTTP LAN addresses (now has a fallback); and signing out left a user's data on the device (now cleared on sign-out, with a warning if edits have not synced). Firestore rules now cap memory content at 100,000 characters.

### Deploy to Firebase Hosting
1. `.env.local` is read at **build** time, so build on a machine that has it (or export the `VITE_*` variables in CI). Never commit it.
2. Firebase console > Authentication > Settings > **Authorized domains**: add your hosting domain.
3. Deploy: `npm run build && npx firebase-tools deploy --only hosting,firestore:rules --project <id>`.
4. Hosting serves `dist/` with an SPA rewrite, a no-cache `sw.js`, immutable hashed assets and basic security headers (see `firebase.json`).
5. **App Check in production:** debug tokens are stripped from production builds, and reCAPTCHA is not used here, so a deployed build only has App Check if `VITE_APPCHECK_TOKEN_URL` points to your own token endpoint (see the App Check section). AI Logic enforces App Check, so without it cloud AI calls from the deployed site will be rejected. Turn enforcement on for Firestore only after you have confirmed tokens are accepted.
6. The JS bundle is one ~970 kB file (296 kB gzipped), on purpose: the service worker precaches exactly what `index.html` references, so every page works offline after the first visit. Lazy route chunks would break that unless the service worker is changed to precache them.

### First-run checklist (about 15 minutes)
1. Register, create a memory, reload: it persists. Sign in on a second browser: it appears there.
2. DevTools > Network > Offline: create, edit and delete a memory. The topbar shows "Offline · N pending". Go online: it changes to Synced, with no duplicates in Firestore.
3. Edit the same memory in two browsers, one offline: the newer edit wins and Settings shows a resolved conflict.
4. In the editor, run Summarize and Suggest tags. The badge should read On-device AI when the Chrome model is ready, otherwise Cloud AI. Run Extract tasks: it should be Cloud AI, and offline it should show a message.
5. Ask the assistant "What did I discuss with Ahmed?" (the sample data includes it). Check that the references list the memories used.
6. Production build: `npm run build && npm run preview`, load once, go offline, reload. The app should still open with your data.
7. Sign out: your data disappears from the device. Sign back in: it returns from Firestore.

### Known limitations
- Search is keyword based, not semantic.
- Conflict resolution is per document (last writer wins), not per field.
- Reminders are in-app only; there are no push notifications.
- On-device AI is English only in this build and needs desktop Chrome with the Prompt API.
- Generated app icons are placeholders.
