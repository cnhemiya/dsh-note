# dsh-note User Manual

> Applies to: dsh-note 0.3.0+ · DeepSeek Harness client plugin
> Related docs: [README.en.md](../../README.en.md) (overview & quick start) · [docs/DETAIL.md](../DETAIL.md) (behavioral details & data specs) · [docs/changelog/](../changelog/) (change history)
> Language: [中文](manual.zh_CN.md) · English (this document)

## Contents

1. [Introduction](#1-introduction)
2. [Installation](#2-installation)
3. [Interface Overview](#3-interface-overview)
4. [Basic Operations](#4-basic-operations)
5. [Import & Export](#5-import--export)
6. [Settings (Options Area)](#6-settings-options-area)
7. [Data & Backup](#7-data--backup)
8. [Keyboard & Accessibility](#8-keyboard--accessibility)
9. [Troubleshooting](#9-troubleshooting)
10. [FAQ](#10-faq)
11. [Known Limitations](#11-known-limitations)

## 1 Introduction

dsh-note is a sticky-notes plugin for DeepSeek Harness (DSH): record plain-text notes inside the conversation UI and send their content to the current conversation with one click for the AI to use.

- **Shared across conversations** (since 0.3.0): all notes live in a single global pool, visible and usable from any conversation; pinned notes appear in the quick strip of any conversation.
- **Your data**: stored only in browser local storage (localStorage) — no server, no network requests, no telemetry.
- **Plain text**: note content is plain text (no Markdown rendering); no tags, no folder hierarchy.
- **AI integration is L1**: you actively insert note content into the conversation input; the agent never reads or writes notes on its own.

## 2 Installation

**Prerequisite**: DSH 0.3.0-rc.2 or a compatible version (`engines.dsh` lower bound `^0.3.0-rc.2`).

**Option 1: plugin manager (local directory)** — add this directory in the DSH plugin manager (local-directory install). Enabled by default after installation; the notes icon entry appears in the composer tool row.

**Option 2: install from source** —

```bash
# Clone and install into a profile (linked-directory install)
git clone https://github.com/cnhemiya/dsh-note.git dsh-note
dsh plugin --profile web add ./dsh-note

# Or install directly from GitHub (no clone needed)
dsh plugin --profile web add github:cnhemiya/dsh-note
```

> The profile name can be changed — the examples use `web`; swap in the name of any other profile.

**Taking effect**: changes to the plugin code or cordis.patch.yml require restarting DSH; UI-only changes just need a page refresh.

## 3 Interface Overview

| Element | Location | Description |
| --- | --- | --- |
| Notes entry | Right side of the composer tool row (icon only) | The only entry to the management panel; highlights with a background while open. Icon size configurable (see Settings) |
| Pinned quick strip | Below the input card (dock area) | Shows all pinned notes (cross-conversation, cap of 6 — provisional); click an item to open that note, or the adjacent button to send it to the conversation |
| Management panel | Floating overlay (above the whole window) | Hosts the list, search & filter, editor, import/export, and the options area |

> The entry and quick strip live inside a conversation (shown when a session exists); the panel is a frame-level overlay. While the panel is open, clicking the mask closes it (provisional behavior), as does clicking the entry again or pressing Escape.

## 4 Basic Operations

### 4.1 Create a note

Click "New note" in the panel toolbar — an empty note is created immediately and the editor opens with focus. Typing auto-saves (500 ms debounce). Collapsing the editor or closing the panel discards empty notes automatically; the list never keeps a "(empty note)" row.

### 4.2 Editing & auto-save

- Edits auto-persist with a 500 ms debounce; within the debounce window the save button shows an unsaved indicator (dot + accessible text).
- Switching notes or collapsing the editor flushes the current draft first; closing the panel flushes too.
- Unchanged content does not advance the update time or re-sort the list.
- Note content is plain text (no Markdown).

### 4.3 Pin

The list-row toggle and the editor switch (role="switch") stay in sync. Pinned notes always sit on top of the list and appear in the dock quick strip — **visible across conversations** (since 0.3.0).

### 4.4 Delete

The delete button (list row or editor) opens a light confirmation dialog: focus enters the dialog on open (defaulting to Cancel), Escape cancels, deletion happens only on confirm, and focus returns to the trigger element afterwards. Cancel or Escape keeps the note.

### 4.5 Search & filter

- Case-insensitive keyword matching against note content; 300 ms input debounce; clearing restores the full list.
- "Pinned only" switch; combines with the keyword; one-click filter reset.
- Search and filter never interrupt an ongoing edit.

### 4.6 Send to conversation (L1)

List rows, the editor, and the quick strip all offer "Send to conversation":

- Note content is inserted into the **current conversation's** input (since 0.3.0: notes have no conversation ownership — sending from any conversation lands in that conversation's input).
- Not auto-submitted — you press send; the agent sees it next turn.
- Sending from the editor uses the current draft (WYSIWYG): the draft is flushed first, so what you send matches what you see; list rows and the strip send saved content.
- If insertion is rejected (draft changed or submit locked), it retries once automatically; success and failure are both reported via a toast ("The conversation input is unavailable", "The note is empty", "The input area refused the insertion; please retry").
- Toast retention: 2 seconds for success, 4 seconds for errors (since 0.3.0); manually closeable.

## 5 Import & Export

### 5.1 Export

The panel toolbar's "Export" serializes global-pool notes to a JSON file (selected rows if any are checked, otherwise everything). File format: `schemaVersion` (currently 3) and `exportedAt`; entries carry `id`, `content`, `pinned`, `createdAt`, `updatedAt` (no sessionId, no tags). Filenames look like `dsh-note-notes-<timestamp>.json` (provisional naming).

### 5.2 Import

Pick a JSON file and preview first: the count and conflict details (a conflict means "same id, different updatedAt"; same id with the same updatedAt is the same version — merged idempotently, not counted as a conflict). Then choose "Overwrite" (replace conflicts with the imported item) or "Skip conflicts" (keep local), or cancel. Imported data joins the global pool.

### 5.3 Legacy compatibility

Legacy v1 files (with tags) and v2 files (with sessionId) import fine: those fields are silently dropped and content is preserved. Export-then-import round-trips losslessly.

## 6 Settings (Options Area)

The settings icon button next to the panel header's close button opens/closes the options view; with the options view open, Escape returns to the list first, then Escape closes the panel.

| Setting | Values | Description |
| --- | --- | --- |
| Language | Follow system / Chinese / English | Follow system = the DSH global language setting (browser language when unset); an explicit choice is a plugin-level override affecting only the notes plugin UI — it does not change the global setting or the rest of the host UI |
| Icon size | 12–256 px integer, default 20 | Affects the notes entry icon only; the entry's hit area grows/shrinks with it |
| Panel width | 320–1280 px integer, default 380 | Fixed width of the panel card (added in 0.3.0) |
| Panel height | 320–1280 px integer, default 640 | The panel card height **cap** — shrinks with content, capped at the set value (added in 0.3.0, replacing the old 72vh cap) |

- Numeric inputs commit on blur or Enter; invalid values (non-integer, out of range) fall back to the default with an inline hint.
- The "Restore defaults" button sits on the icon-size row: language, icon size, and panel width/height all reset together.
- Settings apply immediately and persist at browser level (global, cross-session); they are **not** part of JSON export/import.

## 7 Data & Backup

### 7.1 Where data lives

Browser local storage (localStorage), under the keys `dsh-note:meta` (version envelope, schemaVersion 3), `dsh-note:notes` (the global pool — all notes), and `dsh-note:prefs` (plugin settings). **Data is isolated per browser and per address (origin)** — switching browsers, switching the access address (different port or hostname), or clearing cache means the original data is no longer reachable.

### 7.2 Cross-conversation sharing & migration

All notes live in a single global pool, visible and usable across conversations (since 0.3.0). When upgrading from older versions (per-session partitions), migration runs automatically on read: partitions merge into the global pool (same id keeps the newer updatedAt) and old partition keys are deleted — transparent to the user.

### 7.3 Backup advice

- Export JSON backups regularly (especially for important notes); to move machines: export → import in the new environment.
- Switching browsers or clearing cache loses data (no server-side copy); settings are lost too — just re-set them (settings have no export path).
- Capacity guard: when the global pool's estimated size exceeds the 4MB threshold you are prompted to export a backup; write-quota failures come with a reason.

## 8 Keyboard & Accessibility

| Key | Behavior |
| --- | --- |
| Escape | In the panel: options view open → back to list first; import preview → cancel it first; otherwise close the panel. In the confirmation dialog: cancel |
| Enter | Commits a numeric input (blur commits too) |
| Tab / Shift+Tab | Focus trap inside the panel: cycles between first and last focusable elements, never escaping the panel |

Focus management: opening the panel moves focus into it; creating a note focuses the editor; after a delete confirmation focus returns to the trigger element. Accessibility: entry aria-label/aria-expanded; panel dialog semantics (aria-modal); light confirmation alertdialog semantics; pin toggle role="switch" + aria-checked; list/listitem roles; toasts role="status" ("alert" for errors).

## 9 Troubleshooting

| Symptom | What to check |
| --- | --- |
| No notes entry visible | Is the plugin enabled (plugin manager)? Are you in a conversation (the entry is session-bound)? Is the tool row occupied by an expanded state (when activity expands, the whole tool row hides, including the entry) |
| Panel closes on mask click | Current behavior: clicking the mask closes the panel (provisional; tracked in the issue ledger) |
| Send fails with "The conversation input is unavailable" | The current conversation's input is unavailable (e.g. submit locked); retry later |
| Send fails with "The input area refused the insertion; please retry" | Draft changed or submit locked; it already retried once; retry later |
| Import fails | Follow the reason: invalid JSON / no notes array / unsupported version / empty file; legacy v1/v2 files import fine (fields ignored, content preserved) |
| Notes "disappeared" | Check whether the browser and access address match the original environment (data is isolated per origin); whether the cache was cleared; recover by importing an exported file in the current environment |
| UI language unexpected | Check the Language setting: Follow system follows the DSH global language (browser language when unset); an explicit choice overrides only the notes UI |
| Odd panel size | Check the panel width/height settings; "Restore defaults" resets them together |

## 10 FAQ

**Q: Are notes shared between conversations?**
A: Since 0.3.0, yes — visible and usable from any conversation within the same browser environment. Not shared across users/browsers (data lives in each browser locally).

**Q: Can the AI read my notes directly?**
A: No. AI integration is L1 only — after you send note content into the conversation input, the agent sees it in the conversation; the agent never reads or writes notes on its own.

**Q: Is Markdown supported?**
A: No — notes are plain text.

**Q: Are there tags or folders?**
A: No — flat notes (tags were removed in 0.1.3; no folder hierarchy).

**Q: Where is my data? How do I move to a new machine?**
A: Browser local storage (isolated per browser and per address). To move: export JSON in the old environment → import in the new one.

**Q: How many pinned notes does the quick strip show?**
A: Up to 6 (provisional value, pending a decision; tracked in the issue ledger).

**Q: Are settings included in exports?**
A: No — settings persist under their own key and are excluded from JSON export/import; re-set them after a loss.

## 11 Known Limitations

- Switching browsers or clearing cache loses data (notes and settings alike); workarounds: regular JSON exports, re-set settings after a loss.
- AI integration is L1 only; no agent tool read/write.
- Plain text only, no Markdown.
- Flat notes: no tags, no folder hierarchy.
- The full list with acceptance rationale: [docs/spec/known-limitations.md](../spec/known-limitations.md); provisional values and pending decisions: [docs/spec/issue-ledger.md](../spec/issue-ledger.md).

---

*This manual applies to dsh-note 0.3.0; behavioral details and data specs are authoritative in [docs/DETAIL.md](../DETAIL.md); see [docs/changelog/](../changelog/) for change history.*