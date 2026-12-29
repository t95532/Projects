# ProgressMiles — Database Schema (local storage)

| | |
|---|---|
| Status | **Approved 2026-11-22**, with the §14 recommendations accepted. Implementation in progress (Phase 3). |
| Last updated | 2026-11-22 |
| Engine | IndexedDB in the user's browser, accessed through **Dexie 4.4.x** (Apache-2.0) — TD-002, TD-008 |
| Related | [RESUME_DATA_MODEL.md](RESUME_DATA_MODEL.md) (document shapes) · [SYSTEM_ARCHITECTURE.md](SYSTEM_ARCHITECTURE.md) §4 · [SECURITY.md](SECURITY.md) |

This document describes **how** data is stored, versioned, validated, synchronised between tabs, backed up and deleted. **What** a resume contains is defined in RESUME_DATA_MODEL.md, and is not repeated here.

---

## 1. Principles

1. **Local and private.**
   - All data lives in the browser's IndexedDB for the ProgressMiles origin.
   - Nothing is transmitted.
   - Data is never written to `localStorage`, cookies or the URL.
2. **Validated on every boundary.**
   - Every record read from IndexedDB passes `migrate()` and then Zod validation before the app uses it.
   - Every write is validated first.
   - The database is treated as untrusted input: it can be corrupted, edited by devtools or written by an older or newer app version.
3. **Never lose data silently.**
   - Records that fail validation are moved to a quarantine table, not deleted.
   - Saves that fail are reported to the user with the reason.
4. **One writer per record at a time.**
   - Optimistic concurrency, using a `revision` counter, prevents two tabs from overwriting each other.
5. **Sync-ready, not sync-dependent.**
   - IDs, revisions and timestamps are designed so cloud sync can be added later (TD-008) without rewriting records.
6. **Only what is needed.**
   - No analytics, usage logs or derived personal data are stored.
   - Undo/redo history lives in memory only.

## 2. Database

| Property | Value |
|---|---|
| Name | `applymate` |
| Dexie schema version | `1` (this document) |
| Origin scope | Per browser profile and per site origin (e.g. `https://applymate.app`, `http://localhost:5173` are separate databases) |
| Encryption at rest | None at the application level; protected by the operating-system account and browser profile (see §11) |

## 3. Tables (Dexie schema version 1)

```ts
db.version(1).stores({
  resumes:    'id, updatedAt',          // primary key: id (UUID); index: updatedAt (library sort)
  profiles:   'id',                     // master profile(s); v1 uses exactly one
  assets:     'id, createdAt, sha256',  // binary assets (resume photos); sha256 indexed for de-duplication
  settings:   'key',                    // validated key-value app settings
  meta:       'key',                    // installation metadata
  quarantine: '++qid, table, quarantinedAt', // records that failed migration/validation
});
```

Only fields used for querying are indexed. All other fields are stored, but not indexed.

### 3.1 `resumes`

| Field | Type | Indexed | Notes |
|---|---|---|---|
| `id` | UUID v4 string | **primary key** | `crypto.randomUUID()` |
| `updatedAt` | ISO-8601 string | ✓ | Library sorted newest first |
| *…all other `ResumeDocument` fields* | | | `schemaVersion`, `title`, `targetRole`, `basics`, `sections`, `templateId`, `settings`, `revision`, `createdAt`, `sourceProfileId` |

- **One record = one complete `ResumeDocument`.**
  - A resume is small: typically 5–50 KB of JSON.
  - Storing it whole makes a save atomic and a backup trivial.
- **The library list reads full records.** At the expected scale (≤ 200 resumes ≈ ≤ 10 MB) this is fast. If measurements show otherwise, add a `resumeSummaries` table (migration path §7).
- **Photos are referenced by `basics.photoAssetId`.** They are never embedded.

### 3.2 `profiles`

| Field | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| *…`Profile` fields* | | `schemaVersion`, `basics`, `sections`, `revision`, `createdAt`, `updatedAt` |

- v1 has **one** profile. Its id is stored in `meta['activeProfileId']`.
- The profile is created lazily, the first time the user saves profile data.
- Resumes **copy** from the profile (TD-014). No foreign-key cascade exists.

### 3.3 `assets`

| Field | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `createdAt` | ISO string | Indexed (cleanup) |
| `mimeType` | `'image/jpeg'` \| `'image/png'` | After re-encoding |
| `bytes` | `Blob` | ≤ 2 MB after re-encoding; EXIF/GPS stripped (SECURITY.md) |
| `width`, `height` | number | Pixels |
| `sha256` | hex string | Detects identical photos on backup import, so they aren't stored twice |

**Lifecycle**

- An asset is created when a photo is added.
- It is referenced from `resume.basics.photoAssetId` or `profile.basics.photoAssetId`.
- **Garbage collection** runs after a resume or profile is deleted or its photo is replaced, inside the same transaction: assets referenced by no resume and no profile are deleted.

### 3.4 `settings`

Key-value pairs. **Every key has its own Zod schema and default**: unknown keys are ignored, and an invalid value falls back to its default.

| Key | Value | Default | Phase |
|---|---|---|---|
| `library.sort` | `'updated' \| 'title' \| 'created'` | `'updated'` | 3 |
| `backup.lastExportedAt` | ISO string \| null | null | 3 |
| `backup.reminderDismissedAt` | ISO string \| null | null | 3 |
| `storage.persistRequestedAt` | ISO string \| null | null | 3 |
| `editor.defaultTemplateId` | string | `'ats-standard'` | 4 |
| `ai.*` | provider, model, parameters, remembered consents | — | 7 |

**API keys are not stored here.** They will live in a separate `secrets` table, added in Phase 7 as Dexie version 2. That table is never included in backups or exports, and never logged.

### 3.5 `meta`

| Key | Value | Notes |
|---|---|---|
| `installId` | UUID | Random; identifies this browser installation. Prepares for sync conflict resolution. **Never transmitted** in v1. |
| `createdAt` | ISO string | First use |
| `activeProfileId` | UUID \| absent | §3.2 |
| `lastOpenedAppVersion` | semver string | Detects upgrades and downgrades |

### 3.6 `quarantine`

| Field | Type | Notes |
|---|---|---|
| `qid` | auto-increment | Primary key |
| `table` | `'resumes' \| 'profiles' \| 'settings'` | Indexed |
| `quarantinedAt` | ISO string | Indexed |
| `reason` | string | Validation or migration error summary. It holds no field values: only paths and messages (e.g. `sections[2].items[0].dates.start.year: expected number`). |
| `record` | unknown | The original raw record, unchanged |

- **Why:** a corrupted or future-format record must never crash the app, and it must never be silently destroyed.
- **What the user sees:** the library shows "1 resume could not be opened", with actions to *Download raw data* (JSON) or *Delete permanently*.
- **Backups:** quarantined records are included in full backups, so moving to a newer app version can recover them.

## 4. Record validation and document migrations

There are **two independent version numbers**:

| Version | What it covers | Changes when | Handled by |
|---|---|---|---|
| Dexie schema version (`db.version(n)`) | Tables and indexes | A table or index is added, removed or changed | Dexie `.upgrade(tx => …)` |
| Document `schemaVersion` (in each record) | Shape of a `ResumeDocument` / `Profile` | Data model changes (RESUME_DATA_MODEL.md) | Pure functions `migrateV1toV2`, … in `packages/resume-schema` |

**Read path** (every read):

```
raw record → migrate(raw)           // apply v_n → v_n+1 … → current, pure functions
           → Zod parse (current)    // strict: unknown fields rejected
           ├─ ok    → use; if migrated, write back lazily on next save
           └─ error → move to quarantine (same transaction), report to UI
```

**Write path** (every save):

```
doc → Zod parse → revision check (§5) → put()
```

Invalid documents are never written. That would be a programming error: the error is surfaced, and the previous version stays intact.

**Eager migration.** When a Dexie version upgrade runs, all records are migrated in the upgrade transaction. A failing record is quarantined, and the upgrade continues.

**Rules**

- Migrations are append-only. Old migration functions and their fixtures are kept permanently.
- Every migration has fixture tests: an old-format record goes in, and the expected current-format record comes out.
- **Downgrades are not supported.** When the stored data is newer than the app, the app opens in **read-only mode** with the message "This data was saved by a newer version of ProgressMiles. Reload to update." This covers:
  - **a database version greater than the app's.** Dexie 4 does *not* raise `VersionError` in this case: it opens the newer database. So `openLocalStore()` compares the native version (`backendDB().version / 10`) with `DB_SCHEMA_VERSION` after opening. This is verified by a test.
  - a document `schemaVersion` greater than the app supports. Such records are left untouched, and counted in `list().newerVersion`.

  The app never overwrites newer data.

## 5. Concurrency and saving

### 5.1 Optimistic concurrency

Every `ResumeDocument` and `Profile` carries `revision` (an integer starting at 1).

```ts
save(doc, expectedRevision):
  rw-transaction(resumes):
    current = get(doc.id)
    if current && current.revision !== expectedRevision → throw ConflictError(current.revision)
    put({ ...doc, revision: expectedRevision + 1, updatedAt: now() })
```

- A **ConflictError** means another tab, or a backup import, changed this resume.
- The editor never overwrites in that case. It shows: "This resume was changed in another tab. *Reload the latest version* / *Save mine as a copy*."

### 5.2 Autosave

| Rule | Value |
|---|---|
| Debounce | 800 ms after the last change |
| Forced flush | On `visibilitychange` → hidden and on `pagehide` (best effort) |
| In-flight saves | Serialised per resume; at most one pending save, which is coalesced to the latest state |
| Status shown | *Unsaved changes* → *Saving…* → *Saved* / *Save failed — Retry* (announced politely) |
| Retry | Automatic, with backoff: 1 s, 3 s, 10 s; then manual |

Undo/redo history is **in memory only**, so it doesn't survive a reload. This is by design: it keeps storage small and avoids storing intermediate drafts.

### 5.3 Multiple tabs

- A `BroadcastChannel('applymate')` carries change notifications:
  - `{ type: 'saved', table, id, revision, tabId }`
  - `{ type: 'deleted', table, id, tabId }`
  - `{ type: 'cleared' }`

  Messages hold **IDs and revisions only, never content**.
- **Library views** refresh when they receive a notification.
- **An open editor** that receives a newer revision for its resume:
  - with no local unsaved changes: reloads silently;
  - with unsaved changes: shows the conflict choice (§5.1).
- Browsers without BroadcastChannel stay safe: the revision check still prevents overwrites.

## 6. Storage durability and capacity

| Concern | Handling |
|---|---|
| Eviction under storage pressure | `navigator.storage.persist()` is requested after the first successful save. The result is recorded in `settings`. If it is denied, the Privacy page explains the risk and recommends backups. |
| Browser data cleared by the user | It can't be prevented. A **backup reminder** appears when `backup.lastExportedAt` is unset, or older than 30 days while there are changes since. |
| Quota | `navigator.storage.estimate()` is shown on the Privacy page. A warning appears at 80% usage. `QuotaExceededError`: *Save failed — storage is full*, with an action to export a backup. |
| IndexedDB unavailable (some private modes, disabled storage, blocked by policy) | Detected at startup. The app runs in **temporary mode**: data is held in memory, a persistent banner says "Changes won't be saved after you close this tab — download a backup", and export still works. |
| Database blocked by another tab during an upgrade (`blocked` event) | Message: "Close other ProgressMiles tabs to finish updating." Tabs on the old version are told via `versionchange` to reload. |

### Size limits (enforced by validation)

| Item | Limit |
|---|---|
| Single resume JSON | 1 MB |
| Photo after re-encoding | 2 MB, maximum 1200 × 1200 px |
| Resumes per installation | 500 (soft warning at 200) |
| Backup file on import | 50 MB |

## 7. Planned schema evolution

| Dexie version | Phase | Change |
|---|---|---|
| 1 | 3 | Tables in §3 |
| 2 | 8 (table only; used from Phase 7) | `secrets: 'key'`: API keys for optional external AI providers (excluded from backups). Declared early on 2026-12-02 so data upgraded by the Phase 7 preview keeps opening while Phase 7 is on hold |
| (if needed) | 4+ | `resumeSummaries: 'id, updatedAt'`, if library performance requires it |
| (if needed) | P2 | `snapshots: 'id, resumeId, createdAt'`: named versions (FR-C7) |
| (future) | Sync | `deletedAt` tombstones; `serverRevision`; `syncState` table; `ownerId` |

## 8. Repository layer (the only code that touches Dexie)

The UI and stores never import Dexie. They use these interfaces (SYSTEM_ARCHITECTURE.md §4.2).

```ts
interface ResumeRepository {
  list(): Promise<{ items: ResumeSummary[]; quarantined: number; newerVersion: number }>;
  get(id: UUID): Promise<ResumeDocument | undefined>;          // migrated + validated
  create(doc: ResumeDocument): Promise<ResumeDocument>;        // revision = 1
  save(doc: ResumeDocument, expectedRevision: number): Promise<ResumeDocument>; // ConflictError
  duplicate(id: UUID, title: string): Promise<ResumeDocument>; // new id, revision 1, photo asset shared
  rename(id: UUID, title: string, expectedRevision: number): Promise<ResumeDocument>;
  delete(id: UUID): Promise<void>;                             // + asset garbage collection
  subscribe(listener: (e: ChangeEvent) => void): () => void;   // this tab + BroadcastChannel
}
interface ProfileRepository { get(): Promise<Profile | undefined>; save(p: Profile, expectedRevision: number): Promise<Profile>; }
interface AssetRepository   { put(blob: Blob): Promise<AssetRef>; get(id: UUID): Promise<Asset | undefined>; collectGarbage(): Promise<number>; }
interface SettingsRepository { get<K extends SettingKey>(k: K): Promise<SettingValue<K>>; set<K extends SettingKey>(k: K, v: SettingValue<K>): Promise<void>; }
interface DataAdmin {
  exportBackup(): Promise<Blob>;                               // §9
  previewImport(file: File): Promise<ImportPreview>;           // validates, writes nothing
  applyImport(preview: ImportPreview, mode: 'add-copies' | 'replace-all'): Promise<ImportResult>;
  deleteEverything(): Promise<void>;                           // §10
  storageReport(): Promise<{ usage: number; quota: number; persisted: boolean }>;
}
```

- **v1 implementation:** `Local*Repository` classes, in `apps/web/src/repositories/local/`.
- **Errors are typed:**

  | Error | Meaning |
  |---|---|
  | `ConflictError` | Another tab or an import changed the record |
  | `RecordNotFoundError` | The record was deleted (e.g. in another tab). It is not named `NotFoundError`, which collides with a Dexie built-in that Dexie re-wraps. |
  | `RecordQuarantinedError` | The record failed validation and was moved to quarantine |
  | `DocumentTooLargeError` | The document exceeds the 1 MB limit |
  | `ValidationError` | Field paths and messages only, never values |
  | `StorageFullError` | Storage quota exceeded |
  | `StorageUnavailableError` | IndexedDB cannot be used |
  | `NewerDataError` | Data was saved by a newer app version |

## 9. Backup file

The format is defined in RESUME_DATA_MODEL.md §7. Storage-specific rules:

**Export contents**

- All resumes, the profile and settings.
- Assets referenced by them, as base64 with their `sha256`.
- Quarantined records.
- **Excluded:** `secrets` (Phase 7), `meta.installId` and undo history.

**File name:** `ProgressMiles-backup-YYYY-MM-DD.json`. It is created in memory and downloaded; it is not uploaded anywhere.

**Import** (`previewImport`, then `applyImport`):

1. Reject files over 50 MB.
2. Parse in a Web Worker.
3. Check `format` and `formatVersion`.
4. Migrate and validate every record.
5. Show a preview listing valid and invalid records. **Nothing has been written yet.**
6. Apply the chosen mode:
   - **Add as copies:** imported resumes receive new UUIDs, revision 1, and titles suffixed "(imported)" if a title clashes. Assets are deduplicated by `sha256`.
   - **Replace everything:**
     1. Requires a confirmation dialog.
     2. Offers to download a backup of the current data first.
     3. Clears all tables except `meta`, then writes the backup in **one transaction**. A failure rolls everything back.
7. Notify other tabs: `{ type: 'cleared' }` after a replace, `saved` after added copies.

## 10. Deletion

| Action | Effect |
|---|---|
| Delete resume | Confirmation dialog, then hard delete of the record, plus garbage collection of orphaned assets, in one transaction. Other tabs are notified. |
| Delete profile data | Same as above. Resumes keep their copied data (TD-014). |
| **Delete everything** | Confirmation dialog naming the consequence, with an offer to export a backup first. Then `db.delete()`, which removes the whole IndexedDB database including `meta` and `quarantine`. Then the in-memory state is reset and other tabs are told to reload. No ProgressMiles data remains on the device afterwards; this is verified by an E2E test that inspects IndexedDB. |

v1 uses hard deletes; there is no trash. Tombstones are introduced only when sync exists (§7).

## 11. Privacy and security notes

- **IndexedDB is not encrypted by the app.** Anyone with access to the user's unlocked OS account and browser profile can read it. This matches the threat model of a local application (SECURITY.md).
  - Optional passphrase encryption is a possible future feature, using WebCrypto AES-GCM with a PBKDF2/Argon2-derived key.
  - Trade-off: a forgotten passphrase means unrecoverable data.
  - Not in v1; noted for the product backlog.
- **No personal data in logs or errors.**
  - Validation errors carry field paths and messages, never values.
  - Quarantine `reason` follows the same rule.
- **Cross-tab messages carry IDs and revisions only.**
- **Data is scoped to the origin.** Other websites cannot read it (same-origin policy). The production CSP (SECURITY.md §3) and the absence of third-party scripts protect against XSS-based reads.

## 12. Testing plan

| Test | Level | Tool |
|---|---|---|
| Repository CRUD, duplicate, rename, delete + asset GC | Integration | Vitest + **fake-indexeddb** (Apache-2.0, dev only) |
| Revision conflicts (two writers) | Integration | Vitest + fake-indexeddb |
| Quarantine of corrupted, future-version and unparseable records; read-only mode on newer data | Integration | Vitest + fake-indexeddb |
| Document migrations | Unit | Fixture per version |
| Settings: unknown keys ignored; invalid values fall back to defaults | Unit | Vitest |
| Backup round-trip: export → import (copies / replace) → deep-equal; invalid backups rejected with nothing written; replace rolls back on failure | Integration | Vitest |
| Persistence across reload; autosave status; flush on hide | E2E | Playwright (all engines) |
| Two tabs: change notification, conflict prompt, no silent overwrite | E2E | Playwright (two pages, same context) |
| Delete everything: IndexedDB database gone | E2E | Playwright (`indexedDB.databases()`) |
| IndexedDB unavailable → temporary mode banner | E2E | Playwright with IndexedDB disabled by init script |
| Quota exceeded → *Save failed* with export action | Integration | Vitest with a fake that throws `QuotaExceededError` |

## 13. Dependencies introduced by this design

| Package | Version | Licence | Purpose | Shipped? |
|---|---|---|---|---|
| `dexie` | 4.4.x | Apache-2.0 | IndexedDB wrapper: versioned schemas, upgrades, transactions | Yes (≈ 30 KB gzip; loaded with the app shell or lazily with the library route — measured during implementation) |
| `zod` | 4.6.x | MIT | Validation of every record (RESUME_DATA_MODEL.md) | Yes |
| `fake-indexeddb` | 6.2.x | Apache-2.0 | In-memory IndexedDB for Node tests | No (dev only) |

## 14. Decisions (approved 2026-11-22: recommendations accepted)

1. **Hard delete without a trash** in v1 (§10). The alternative is a 30-day trash, which adds complexity and storage use. *Recommended: hard delete with a confirmation dialog.*
2. **Temporary (in-memory) mode** when IndexedDB is unavailable (§6). The alternative is refusing to run. *Recommended: temporary mode with a persistent warning and export available.*
3. **Backup reminder** after 30 days with changes (§6). *Recommended: yes, dismissible.*
4. **Application-level encryption:** out of scope for v1 (§11). *Recommended: backlog item, revisit before public launch.*

## 15. Implementation notes (Phase 3 M4, 2026-11-22)

How the approved design was implemented, where the text above left a choice open:

- **Backup reminder rule (§6, §14.3).** §6 says "unset, or older than 30 days"; §14.3 says "after 30 days with changes". Implemented as both together: remind only when there are changes after the last backup **and** 30 days have passed since that backup (or since first use, if there never was one), unless dismissed in the last 30 days. A new user is therefore not asked on day one. Shown on the library page; hidden in temporary mode, which has its own permanent banner. (`features/data/backupActions.ts`, unit-tested.)
- **Backup contents (§9).** `setAside` carries quarantined, damaged and newer-version records unchanged. Assets carry `width`, `height` and `sha256`. Only `library.sort` travels as a setting: `backup.*` and `storage.*` describe this device, not the user's preferences. The format is in RESUME_DATA_MODEL.md §7.
- **Import (§9).** Files are parsed and validated in a same-origin module worker, with a main-thread fallback. Damaged and newer-version records in a backup are **set aside into quarantine** on import, never dropped. Hashes of photos are recomputed before the write transaction starts.
- **Change messages (§5.3).** `{ type: 'erased' }` was added for "Delete everything". Tabs that receive it close storage and show "All ProgressMiles data was deleted", with a **Start again** button. They do not reopen storage on their own, so the database is not silently recreated. An open editor treats `cleared` (restore) as an external change: it reloads if there are no unsaved edits, and otherwise pauses autosave and asks.
- **Delete everything (§10)** works whether or not this tab has opened storage. The Privacy page opens storage only when one of its actions is used.
- **Temporary mode (§6)** runs the same repositories on an in-memory IndexedDB (TD-021).
- **Storage full.** When a save fails, the editor offers **Download this resume**: a backup file with just that resume, built without touching storage.

## Emergency copies outside IndexedDB (Phase 8, 2026-12-02)

When a page is hidden or closed with unsaved edits, the editor writes the unsaved document synchronously to `localStorage` under `applymate.draft:<resume id>`, because the asynchronous IndexedDB save can be cut off when a mobile browser ends the page. The copy holds the revision it started from; on the next open it is restored (as an undoable change, then saved normally) only if that revision is still the stored one, otherwise it is discarded. It is removed after every successful save and by `Delete everything`, never written in temporary mode, and validated with the resume schema when read. It is not part of backups.
