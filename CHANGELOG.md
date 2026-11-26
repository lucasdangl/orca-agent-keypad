# Changelog

All notable changes to this project are documented here. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), versioning: [SemVer](https://semver.org/).

## [Unreleased]

### Added

- **Working key** (`Orca Working`): how many agents work right now, on a key or not; a press jumps to the one working longest, again to the next.
- **Answer pad:** while the chat in front in Orca asks a question or wants a permission, the Pane keys turn into Esc / Other 🎤 / ↑ / 1 / 2 / ↓ / 3 / 4 / Send and send key presses to Orca; the digit keys show the option text. Send submits with Enter in the free-text field (↑ gets there from the options; Enter on an option only toggles it in a multi-select); Other jumps into the free-text field and starts Orca's dictation (Cmd+E), Send then stops it and submits. New device protocol message `sendKey`.
- **Control keys 7 / 8 / 9 (keypad):** while free, key 7 sorts the auto keys (chats in the order of Orca's left sidebar: groups, projects and workspaces as listed there, gaps closed), key 8 focuses the input of the chat in front (through Orca computer use) and starts and stops Orca's dictation in it (Cmd+E), pausing Spotify or Apple Music meanwhile (AppleScript; macOS asks once) and playing exactly what it paused again after, key 9 sends (Enter, stopping dictation first).
- **Matrix rain on empty keys (keypad):** a rain of code glyphs falls over the whole 3 x 3 deck; every Pane key without a chat shows its tile of it. No white flashes: the Logi service draws an image of one single colour as white, so a tile without a glyph keeps a tiny near-black mark.
- **Hold resets a key (keypad):** holding a Pane key sets it back to auto-fill (it shows "Auto", then the next free chat), also a key mapped or emptied by hand; a tap on an empty key opens the Orca panel at it to map a chat (else Cmd+Option+K or the status bar). The Stream Deck keeps hold = panel.
- **Auto-fill is on, for chats only (keypad):** Pane keys nobody mapped take free agent chats in a fixed order and keep them while they exist; terminals go on a key only when mapped by hand, and a key you clear in the panel stays empty.
- **Done key** (`Orca Done`, teal): how many agents finished and are unread, on a key or not; a press opens the one that finished first and reads it. Opening the chat in Orca reads it too. Completions from before the plugin started do not count.
- **The Attention key blinks** while an agent needs you (twice a second, the count stays readable in the dark phase).

### Changed

- Attention and Working show only the number, large and bold on a gradient in the state colour, under a glyph (bell / ring), without a caption. Status keeps its caption.
- The keypad no longer writes the action name ("Orca Attention") under the keys: the plugin ships a default icon template that hides it.
- Plugin A is named Agent Keypad in the Setup checks too, and their install link points to this fork.

## [0.4.0] - 2026-11-20

First release of **Agent Keypad for Orca**, this fork for the Logi MX Creative Keypad.

### Added

- **Logi MX Creative Keypad.** A Logi Actions plugin (`logi-plugin/`, C#) with Pane, Status and Attention keys runs a Node daemon (`packages/logi-daemon`) over a line-based JSON protocol (`docs/device-protocol.md`). `make package-logi` builds and verifies `OrcaKeypad-<version>.lplug4`.
- **Device-neutral deck host** (`packages/deck-host`) behind a `DevicePort`, shared by the Stream Deck and the keypad.
- **Orca agent chats** as panes: listed from `worktree ps`, opened through `terminal.reveal`, and found in front through `session.tabs.list` for hold-to-map.
- Install guide `docs/install-logi.md`.

### Changed

- **Plugin A is Agent Keypad for Orca** (`agent-keypad`): texts for the keypad and Logi Options+, a new icon and cover. Upstream's `agent-deck` keys still work.
- One version for all parts, now including the Logi plugin (`release.ts version`).

### Fixed

- **Pushed statuses are ordered by delivery time.** Orca reports a turn's start again when an agent goes from waiting back to working; the bridge feed dropped that push as stale, and the key stayed on "needs you" for the rest of the turn.

## [0.3.1] - 2026-11-16

### Changed

- **Orca catalog listing.** A clearer plugin description, a reworded caption and a new desk photo in the gallery.
- **Marketplace materials.** Rewritten listing copy, an OpenDeck description, release notes and a renumbered gallery with the desk image first.
- **Shorter README** with a new demo video.
- **More stable replay tests.** The plugin B replay suite waits for inspector replies to settle before each step.
- **Version 0.3.1** across the Stream Deck plugin, the Orca plugin and their manifests.

### Fixed

- **manifest:** switch to SDKVersion 3 for Marketplace DRM

## [0.3.0] - 2026-11-14

Map keys from inside Orca, see at a glance which agent is on each key, and switch between the Elgato app and OpenDeck without losing your setup.

### Added

- **Agent Deck panel in Orca.** Your deck as a grid of numbered keys in Orca's right sidebar, laid out like the real thing (MK.2, XL, Mini, Neo, ...). Click a key, pick a pane, done. Search panes by title, tab, agent or host. Picking a pane that is already on another key moves it, so a pane is never on two keys.
- **Open the panel from anywhere.** Hold a deck key, click "Agent Deck" in Orca's status bar, run "Agent Deck: Open panel" or press Cmd+Alt+K (Ctrl+Alt+K on Windows and Linux). It opens at the key of the pane you are in. Press again to hide the sidebar. While a key is open in the panel, tapping a deck key selects it there instead of focusing its pane.
- **Agent icons on keys.** Pane keys show the agent's own icon for 40+ agents, among them Codex, Cursor, Gemini, Copilot, OpenCode, Droid, Devin, Amp, Kimi and Cline. Claude Code, plain shells and tmux keep their drawn glyph. The logos belong to their owners, see `NOTICE.md`.
- **Elgato app or OpenDeck, your choice.** The plugin recognizes which app is running on macOS, Windows and Linux, and your key mappings carry over when you switch between them.
- **Clearer setup.** The Status key tells you when the Orca plugin is missing, and the Setup tab has a button that installs it. "Check again" shows that it is running, when it last finished, and names the paired servers it could not reach. Both plugins ask you to update when their versions do not match, instead of failing quietly.
- **Event recording for bug reports.** "Agent Deck: Record events" captures what Orca sends the plugin, for up to 10 minutes or 5 MB. It stores only pane ids, states and timestamps: never terminal content, titles, branch names, paths or tokens.
- **Verified downloads.** Release files carry GitHub build attestations. See "Verify the download" in `docs/install.md`.

### Changed

- **One way to map a key.** Holding a deck key opens the panel at that key, for local, SSH and paired-server panes alike. The deck's own "Assign here" mode is gone. If the panel cannot open, the key says "Map in Orca".
- **Fewer permissions.** The Orca plugin asks only for what it uses. Orca will ask you to accept the access once more on update.
- **Needs Orca 1.4.248 or newer.** Older Orca keeps getting v0.2.2 from the catalog.
- **"Hosts down" counts only hosts you use.** A host counts when it last showed a worktree, terminal or agent, or when a key points to it. An unused SSH host or paired server no longer shows as down.
- **Windows: a key press brings Orca to the front.**
- **"Needs you" everywhere.** A key waiting for permission always reads "needs you", whichever way the status arrived.
- **Lighter animation.** The working spinner is smoother with up to two keys working, and keys with nothing to animate no longer repaint.
- **Same look on every OS.** Key text prefers Liberation Sans and DejaVu Sans, so labels lay out the same on Linux and Windows.

### Fixed

- Switching between the Elgato app and OpenDeck left an orphaned plugin behind and nothing synced. Both sides now notice within a few seconds and reconnect.
- The panel says "The Stream Deck plugin is not running." within about 2 seconds of the plugin going away, and shows the grid again by itself when it is back.
- Mapping a pane while Orca showed an SSH host or paired server mapped the first local pane instead. Remote panes are now matched by host, and "Use the focused pane" follows the pane you actually see.
- A pane could end up on two keys. It is now on one key only, and existing mapping files are cleaned on load.
- An agent that crashed showed as "offline" and the Attention key stayed calm. It now shows as an error and counts.
- A key press during an Orca restart failed. It now retries with the new terminal handle.
- The Status key counted a paired server's runtime peers as hosts down, and missed paired servers whose id needs encoding.
- An Orca plugin installed from a local folder was reported as missing.
- On Windows, an `orca.cmd` launcher on `PATH` would not start with recent Node.
- The Setup tab no longer scrolls sideways, and its result marks render on every system.

## [0.2.2] - 2026-11-12

### Fixed

- A shell tab without a title (common after an Orca restart) no longer breaks the whole listing, which made the Status key say "Orca not running" and emptied the pane keys. Fields Orca leaves out read as defaults, and one bad entry is skipped instead of failing the rest.
- When Orca answers but a listing does not parse, the Status key says "unexpected Orca response" and the keys keep their last good state.
- An SSH host with worktrees but no terminals no longer shows as "host down".

## [0.2.1] - 2026-11-11

Renamed to Agent Deck for Orca.

### Changed

- The plugin is now "Agent Deck for Orca": Orca's plugin directory reserves names that start with "Orca" for official plugins. The Orca commands are "Agent Deck: Map pane to key", "Unmap pane" and "Show status". Plugin ids are unchanged, so existing installs update in place and keep their key mappings.

## [0.2.0] - 2026-11-10

Windows and Linux support.

### Added

- **Windows.** Windows 10 or newer, tested with Stream Deck Neo on Windows 11. Reads Orca over the named pipe and finds the per-user Orca install.
- **Linux through [OpenDeck](https://github.com/nekename/opendeck).** Tested with Stream Deck MK.2 on Ubuntu 22.04, same package, same behaviour. Under X11 with `xdotool` or `wmctrl` installed, a key press raises the Orca window.

### Fixed

- Windows: a missing or empty `APPDATA` no longer puts the bridge and mapping files in the wrong folder, and the plugin no longer looks for `orca` in folders another local account could create.
- Linux X11: only the Orca window is raised, not `orca-ide` windows.
- Windows: the bridge and runtime files must be regular files. A symlink is refused, as on macOS.

## [0.1.2] - 2026-11-08

### Removed

- The bundled Stream Deck Mobile key profile: Orca's plugin catalog rejects releases with binary files. Drag the Pane, Status and Attention actions onto keys instead.

## [0.1.1] - 2026-11-08

### Fixed

- Orca's "Install from Git" works with the repository URL (`https://github.com/1am/orca-agent-deck`).

## [0.1.0] - 2026-11-08

First public release.

### Added

- Pane keys show each pane's state (working, needs input, awaiting reply, done, error, offline) and focus the pane in Orca on press. The focused pane's key is drawn light with a state-coloured frame.
- Hold a key to assign the selected pane, or pick one from the searchable pane picker.
- The Attention key counts the panes that need you. The Status key shows setup checks.
- Shell panes without an agent show working while they print and done when the output stops.
- Panes on SSH hosts and paired Orca servers, with host aliases for SSH hosts.
- Local tmux and tmux in Orca SSH worktrees, one agent per tmux session: see `docs/working-with-tmux.md` and `docs/known-issues.md`.
- Key mappings survive a plugin reinstall.
- The Orca plugin pushes agent status to the deck as it changes, with "Map pane", "Unmap pane" and "Show status" commands.
- Pressing a key raises Orca on macOS without the Accessibility permission.
- Both plugins share one version. GitHub releases ship checksums and `collect-diagnostics.mjs`.
