# dsh-note

Language: [中文](README.md) | English · [GitHub](https://github.com/cnhemiya/dsh-note)

[![Version](https://img.shields.io/badge/version-0.2.1-blue)](https://github.com/cnhemiya/dsh-note/releases)
[![License](https://img.shields.io/badge/license-MulanPSL--2.0-green)](LICENSE)
[![DSH](https://img.shields.io/badge/DSH-%E2%89%A50.3.0--rc.2-orange)](package.json)

> Jot down notes while you chat with AI — sticky notes embedded in the conversation, one click to send them into the conversation.

dsh-note is a sticky-notes plugin for DeepSeek Harness (DSH): record plain-text notes inside a session and send their content to the current conversation for the AI to use directly. Pure front-end implementation; data stays in your browser — no need to switch tools while taking notes, and you stay in control of where your notes go.

![The notes management panel at a glance: list, search & filter, editor, and import/export; the options settings entry (v0.2.0) sits at the header right](assets/images/panel.png)

## ✨ Features

- **Embedded in the conversation**: a notes icon entry in the composer tool row, plus a pinned-notes quick strip in the dock below the input card — record and retrieve without leaving the conversation.
- **Frictionless note-taking**: 500 ms debounced auto-save with an unsaved indicator; deletion goes through a light confirmation dialog; abandoned empty notes are cleaned up automatically.
- **Quick retrieval**: case-insensitive keyword search and a "pinned only" filter; pinned notes always stay on top.
- **Send to conversation**: note content is inserted into the current conversation's input (not auto-sent), ready for the AI to work with — sending from the editor uses the current draft (WYSIWYG).
- **Personalization**: a settings button in the panel opens the options area — language (Follow system / Chinese / English, plugin-level override) and icon size (12–256px), persisted at browser level.
- **Your data**: JSON import/export for backup and migration; no network, no telemetry — data never leaves the browser.

## 📦 Installation

Prerequisite: DSH 0.3.0-rc.2 or a compatible version (`engines.dsh` lower bound `^0.3.0-rc.2`).

**Install from the plugin manager (local directory)**: add this directory in the DSH plugin manager (local-directory install, plugin_manager's `install_bundle`). Enabled by default after installation; the notes icon entry appears in the composer tool row.

**Install from source**:

```bash
# Clone and install into a profile (linked-directory install)
git clone https://github.com/cnhemiya/dsh-note.git dsh-note
dsh plugin --profile web add ./dsh-note

# Or install directly from GitHub (no clone needed):
dsh plugin --profile web add github:cnhemiya/dsh-note
```

> The profile name can be changed — the examples use `web` (the most common one); swap in the name of any other profile. This repository is open source (MulanPSL-2.0); the repository URL and clone command can be referenced publicly.

**Taking effect**: changes to the plugin code or cordis.patch.yml require restarting DSH; UI-only changes just need a page refresh.

## 🚀 Quick Start

1. Open any session — a notes icon entry appears at the right of the composer tool row.
2. Click the entry to open the management panel, click "New note" and type — it auto-saves after 500 ms, and the save button briefly shows an unsaved indicator.
3. Pin an important note — it stays on top of the list and appears in the dock quick strip.
4. Click "Send to conversation" — the note content enters the input; press send and the AI can see it.

## 📖 Usage

- **Entry & panel**: click the tool-row entry to open the floating management panel (list, search & filter, editor, import/export); Escape closes it. The entry is a borderless icon button; the button highlights with a background while the panel is open.
- **Recording**: typing after creating a note auto-saves; switching notes or collapsing the editor flushes first; abandoned empty notes are cleaned up on close.
- **Deleting**: the delete button asks for confirmation first — confirm to delete; cancel or Escape keeps the note and returns focus.
- **Pinning & quick strip**: pinned notes stay on top of the list and appear in the dock quick strip; click a strip item to open that note, or the adjacent button to send it to the conversation directly.
- **Search & filter**: keyword search; a "pinned only" switch; combine the two and reset with one click.
- **Import & export**: export the current session's notes (all or selected) as JSON; import previews the count and conflict details (same id, different version), then choose overwrite or skip.
- **Send to conversation**: note content is inserted into the current conversation's input (not auto-sent) — you send it; sending from the editor uses the current draft (WYSIWYG), while list rows and the strip send saved content.
- **Options**: the settings button in the panel header opens the options view; language is three-state (default Follow system; explicit choices override only the notes plugin UI); icon size is a numeric input (12–256px; invalid values fall back with an inline hint); Restore defaults sits on the icon-size row. Settings apply immediately, persist across sessions, and are excluded from import/export.

> A few interactions are still provisional values (mask-click closing, export file naming, quick-strip capacity, etc.); track them in the [issue ledger](docs/spec/issue-ledger.md).

Behavioral details (fields, keys, state machines) are documented in [docs/DETAIL.md](docs/DETAIL.md) — it is also the source of the plugin manager detail page.

### Data & Privacy

- Stored in the browser locally (localStorage), partitioned per session — notes are session-scoped and not shared across sessions.
- No network requests, no telemetry, no account system; data never leaves the browser.
- **Note**: switching browsers or clearing cache loses data — regular JSON export backups are recommended.

### Known Limitations

- Switching browsers or clearing cache loses data (see above for backup).
- Notes are session-scoped; not shared across sessions.
- AI integration is limited to "send to conversation"; the agent does not read or write notes on its own.
- Plain text only, no Markdown; flat notes (no tags, no folder hierarchy).
- No quick-create from the dock entry (panel new-note path only).

Full list with acceptance rationale: [docs/spec/known-limitations.md](docs/spec/known-limitations.md).

## 🛠️ Development

This project has no build step — client.js is a single pure-JavaScript file (React.createElement); the host half is an empty apply.

```bash
npm test                        # Tests (Vitest + jsdom, 149 cases)
python3 scripts/doc_guard.py    # Doc gate quick check; --full adds negative-fixture reconciliation
```

Implementation constraints, the decision ledger, and the spec system: see [AGENTS.md](AGENTS.md) and [SPEC.md](SPEC.md) (including the volume map and numbering system). Before changing external behavior, read the behavior contracts and red-line volumes first (entry via the SPEC.md volume map).

## 📄 License

Mulan Permissive Software License, Version 2 (MulanPSL-2.0) — see [LICENSE](LICENSE).
