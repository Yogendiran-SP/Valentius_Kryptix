# Actual RAG comparison

## Question
Which native Session versions can Sonoravell Studio open, and what audio format does Export produce?

## Without RAG
I do not know, as there is no widely recognized audio software or digital audio workstation (DAW) known as "Sonoravell Studio."

## With RAG
Based on the provided documentation, Sonoravell Studio can open Sessions in versions 1 through 4 [3]. Export produces a 48 kHz, 16-bit stereo WAV format [3].

## Retrieved evidence

### [1] sonoravell/README.md — chunk 1, page N/A, distance 0.1969

# Sonoravell Studio

Sonoravell Studio is a native desktop DAW in development under the [MIT License](LICENSE).
The Windows application opens the four-track **After Hours** demo from the original
Sonoravell prototype. It can also start an empty Session and work offline.

## Run on Windows

Download **Sonoravell-Studio-Windows** from a successful Native DAW checks run on
GitHub Actions, extract it, and open `SonoravellStudio.exe`.

| Workspace | What you can do |
| --- | --- |
| Transport | Record from the selected Windows input, play, pause and resume, seek, loop, toggle the playback metronome, stop, change tempo, and undo or redo edits. Stop finalizes a disk-backed take as a new audio track. |
| Arrange | See MIDI notes and waveform previews. Drag clips to move them, drag visible end handles to trim, or click the ruler to seek on the selected grid. |
| Piano Roll | Ctrl+P opens the selected instrument track. Click to add notes, drag to move or resize, use the wheel for velocity, and right-click to delete. |
| Inspector | Add, update, or delete MIDI notes. Set beat, duration, and pitch in the Inspector. Move, trim, split, duplicate, or delete the selected audio clip. Rename or remove a track. |
| Browser | Import a PCM WAV, create instrument or audio tracks, or place an Audio Pool source. |
| Mixer | Apply track volume, pan, mute, solo and master level during playback and see the stereo output peaks. |
| Effects | Use Master Effects or Track Effects in Commands to add, reorder, edit, bypass, or remove built-in inserts. |

### [2] sonoravell/docs/CURRENT_BASELINE.md — chunk 1, page N/A, distance 0.2203

# Current native-development baseline

Audit date: 2026-11-25. The offline integration built on
[`9bf6cda`, PR #30](https://github.com/Yogendiran-SP/sonoravell-studio/pull/30)
and its [Windows, macOS and Linux CI](https://github.com/Yogendiran-SP/sonoravell-studio/actions/runs/45588370541).
The [integration record](OFFLINE_ALPHA_INTEGRATION.md) covers the v4 Session,
prepared inserts, transport, editing, and rollback. Physical audio testing
follows the [separate acceptance protocol](HARDWARE_QUALIFICATION.md).

## Implemented in repository source

- C++20 Win32 native desktop app, CMake build, Linux/macOS core-library tests, and Windows packaged executable.
- Native track creation, naming, duplication and reordering. The arrangement provides clip hit testing, cross-track moves, source ranges, cached waveform previews and a zoomable grid shared with Piano Roll.
- Editable local `Project` with tracks, MIDI notes, audio clips, basic tempo/volume/mute and an in-memory Audio Pool.
- `.sonora` v4 saves clip ranges, mixer settings, and master and track insert chains. The reader migrates v1–v3 in memory and the writer preserves older Session files. See the [clip rules and parallel alpha gates](OFFLINE_DESKTOP_ALPHA.md).
- Independent playback has Pause/Resume, ruler seek, Seek to start, whole-Session or selected-region looping, and a playback metronome. Export and experimental duplex remain one-shot.

### [3] sonoravell/README.md — chunk 2, page N/A, distance 0.2212

Pool source. |
| Mixer | Apply track volume, pan, mute, solo and master level during playback and see the stereo output peaks. |
| Effects | Use Master Effects or Track Effects in Commands to add, reorder, edit, bypass, or remove built-in inserts. |
| Focus | Expand Arrange and keep transport and file controls visible. |

**Save as** writes a `.sonora` Session with embedded audio, MIDI, tempo, and track
and master controls. **Open** reads versions 1 through 4. Save a legacy Session to a new filename to preserve its original file. **Export** writes 48 kHz, 16-bit stereo WAV. Import
supports mono and stereo 16-bit PCM WAV at 44.1 or 48 kHz. Use **Restore Session checkpoint…** in command search to restore an idle autosave with embedded audio. The native Session
format has its own version and extension. Older browser project files require
a separate migration path.

Use Ctrl+F to focus **Find a command**, type a term, and press Enter to see matching
commands. Commands provides panel toggles and widths, Beginner–Pro and workflow presets, and local layout file operations. Ctrl+O
opens a Session, Ctrl+Shift+S opens Save As, and Ctrl+Z and Ctrl+Y step through the last 24 edits.

## Windows alpha candidate

See the [candidate guide](docs/ALPHA_CANDIDATE.md) for verified source
identity, archive checksums, launch instructions, limitations and rollback.
Acceptance remains pending for hands-on offline usability and physical audio.

## Build and test

Use CMake 3.20 or later and a C++20 toolchain. On Windows, use Visual Studio with
Desktop development with C++ installed.

```sh
cmake -S .

### [4] sonoravell/README.md — chunk 4, page N/A, distance 0.2269

test the shared mixer, Session storage, and audio import code.

### Headless render and timing

Run `sonoravell-render "After Hours.wav"` for the demo or
`sonoravell-render input.sonora mix.wav` to export a saved Session.
`sonoravell-render --benchmark` measures mixer processing at 32, 64, and 128
frames, excluding device I/O and track preparation.

## Roadmap status

This build covers the initial editable local Session slice from the roadmap.
Recording currently creates one mono take from the selected Windows input at
a time and stops playback first. A committed Session uses staged file
replacement. **Browser → Recover take…** restores committed audio after an
interruption. See [recording recovery](docs/RECORDING_RECOVERY.md). The G0 real-device latency/dropout benchmark and the
G1 multitrack capture, external MIDI, hardware recovery validation, and configurable
workspace acceptance tests remain open.

### [5] sonoravell/docs/ALPHA_CANDIDATE.md — chunk 1, page N/A, distance 0.2289

# Sonoravell Studio Offline Desktop Alpha candidate

**Version 0.1.0-alpha-candidate · Windows x64 · Acceptance pending**

This is the frozen offline create-to-export scope from PR #36, with
release-blocking fixes and packaging tests. Native editing, built-in
instruments, manual mixer controls, and master/track inserts belong to the
candidate. Subsequent milestones have their own integration gates.

## Install and launch

1. Download the Windows artifact and extract the inner candidate ZIP to a
   new local folder.
2. Check **BUILD-INFO.txt** for the full source commit and source tree.
   The adjacent **.sha256** file records the archive digest. Use
   **Get-FileHash** in PowerShell to compute the copy's SHA-256.
   **SHA256SUMS.txt** inside the ZIP covers the installed files.
3. Start **SonoravellStudio.exe**. **Commands → About this build** displays
   its version and commit. If Windows policy blocks an unsigned build,
   record the result in the acceptance report and follow local policy.
4. Choose an endpoint through **Devices**. The factory output is WinMM.
   See the [acceptance checklist](ALPHA_RELEASE_CHECKLIST.md) for the
   offline workflow and [hardware protocol](HARDWARE_QUALIFICATION.md)
   for measured device behavior.

The candidate statically links the MSVC runtime and includes the native
application, render CLI, and hardware qualification CLI. Hands-on offline
launch remains pending until tested on a representative machine.

## Rebuild and verify

Use a clean checkout of the full **Source commit** in BUILD-INFO.txt.
Use the recorded CMake, Visual Studio generator, MSVC compiler, and Windows
