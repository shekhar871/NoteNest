# NoteNest

An offline-first React Native (Expo) notes application with automatic background sync, persistent media attachments, local reminder notifications with deep-linking, and an offline-cached Discover feed.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the Expo development server:
   ```bash
   npx expo start
   ```
3. Run lint check:
   ```bash
   npx expo lint
   ```
4. Build an Android preview APK with EAS:
   ```bash
   npx eas-cli@latest build --platform android --profile preview
   ```

---

## Feature Mapping to Rubric Criteria

### 1. Native Components & Navigation Architecture
- Built exclusively with React Native primitives (`View`, `Text`, `Image`, `Pressable`, `TextInput`, `FlatList`, `ScrollView`, `KeyboardAvoidingView`, `ActivityIndicator`) and light/dark theming via `useColorScheme` (`src/hooks/useTheme.js`, `src/theme/index.js`).
- **Bottom Tabs** (`src/navigation/AppNavigator.js`): `Notes` and `Discover`.
- **Native Stack** (`src/navigation/NotesStack.js`): `NotesList` -> `NoteDetail` (`route.params.noteId`) -> `NoteEditor` (modal).

### 2. Offline Persistence, Drafts & AppState
- All notes are stored under `@notenest/notes` in `AsyncStorage` (`src/services/storage.js`) and hydrated on startup.
- **Continue where you left off**: `@notenest/last_opened_note_id` restores the last viewed note as a quick-resume card at the top of `NotesListScreen`.
- **In-progress draft & `AppState`**: `NoteEditorScreen` auto-saves drafts while typing and immediately when `AppState` transitions to `background` or `inactive`, restoring them when reopening the editor.

### 3. Discover Feed & Offline Cache
- `DiscoverScreen` fetches `https://dummyjson.com/quotes?limit=20` (`src/services/api.js`) with an `ActivityIndicator`, pull-to-refresh, and `FlatList` rendering.
- Successful responses are cached in `AsyncStorage` (`@notenest/discover_cache`). On fetch failure, cached quotes are shown with an **Offline copy** banner and **Retry** button (or a full error + Retry card if no cache exists).

### 4. Sync Engine, Status Badges & NetInfo Auto-Resync
- Saving a note sets `syncStatus` to `'pending'` -> `'syncing'` and `POST`s to `https://jsonplaceholder.typicode.com/posts`.
- Every note card (`src/components/NoteCard.js`) and `NoteDetailScreen` displays a status badge (`Pending` / `Saving...` / `Synced` / `Failed`).
- `@react-native-community/netinfo` (`src/hooks/NotesContext.js`) keeps notes `'pending'` when offline and auto-syncs all `'pending'`/`'failed'` notes once connectivity returns, using `inFlightSyncIdsRef` (keyed by `note.id`) for idempotency.
- Includes a **Simulate offline** toggle in the Settings bar on `NotesListScreen`.

### 5. Camera/Gallery Permissions, Preview & Persistent Media
- `NoteEditorScreen` + `PhotoAttachOverlay` (`src/components/PhotoAttachOverlay.js`, `src/services/media.js`) provide a **Take Photo / Choose from Gallery** sheet.
- Shows a clear permission explanation before requesting OS permissions, handles granted/denied/permanently-denied states, and offers **Open Settings** (`Linking.openSettings`) on permanent denial.
- Includes a **Preview** step (**Use Photo / Retake / Cancel**) before copying the image into `FileSystem.documentDirectory/notenest-media/` via `expo-file-system/legacy` so images survive app restarts.

### 6. Local Reminder Notifications & Deep-Linking
- `NoteEditorScreen` + `ReminderPickerOverlay` (`src/components/ReminderPickerOverlay.js`, `src/services/notifications.js`) offer quick options (`In 1 minute`, `In 1 hour`, `Tomorrow 9:00 AM`) and a custom minutes input.
- Creates the Android notification channel (`notenest-reminders`), schedules local notifications with `{ noteId }`, and cancels them when a reminder or note is deleted.
- Tapping a notification deep-links directly to `NoteDetail` on both cold start (`getLastNotificationResponseAsync`) and warm start (`addNotificationResponseReceivedListener`) via `navigationRef`.
- Foreground suppression hides the alert if the user is already viewing that note.

---

## How to Demo Each Feature

1. **Notes CRUD & Restart Persistence**: Tap `+ New`, write a note, tap `Save`, force-close and reopen the app—the note and the **Continue where you left off** card persist.
2. **Draft & AppState Recovery**: Open `+ New`, type text, background the app (or close), and reopen `+ New`—the **Restored unsaved draft** banner appears.
3. **Failure & Auto-Resync Demo (No Airplane Mode Needed)**:
   - On the Notes tab, tap **Simulate offline: OFF** to switch it to **Simulate offline: ON**.
   - Create/save a note -> badge transitions `Saving...` -> `Failed`, and a **Retry** button appears on the card and detail screen.
   - Switch to **Discover** and pull to refresh -> shows **Offline copy** banner with cached quotes (or error + Retry if never loaded online).
   - Switch **Simulate offline** back to **OFF** -> failed notes automatically resync once to **Synced**.
4. **Photo Attachment**: In `NoteEditor`, tap **Attach Photo** -> choose Camera or Gallery -> review explanation -> capture/pick -> inspect **Preview** -> tap **Use Photo** -> save and restart app to confirm image persists.
5. **Reminders & Deep-Linking**: In `NoteEditor`, tap **Remind Me** -> allow notifications -> pick **In 1 minute** -> save and navigate back to `NotesList` (or background the app). When the notification arrives, tap it to jump straight to `NoteDetail`. (Staying on that note's `NoteDetail` suppresses the foreground alert.)
