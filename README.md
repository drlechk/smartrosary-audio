# Smart Rosary Audio

Speech packages for the Smart Rosary audio partition and sound themes for models with a speaker.

[Open website](https://drlechk.github.io/smartrosary-audio/)

<a href="https://buymeacoffee.com/drlechk"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy me a coffee" width="180"></a>

The Smart Rosary logo opens the [product home page](https://drlechk.github.io/smartrosary/).

## Layout

- `basic-prayer-texts.json` defines prayer texts and available TTS voice variants.
- `languages/` is the `smartrosary-language` Git submodule with canonical device language definitions.
- `audio-languages/` contains audio-only normalized language text derived from the canonical submodule.
- `mystery-prefix.json` contains language-specific text used to prefix mystery title audio.
- `replace-for-audio.json` contains language-specific text replacements applied before TTS.
- `audio-package.json` records the current published audio package version used by the preview page.
- `generate_audio.py` generates raw MP3 files through the local Chatterbox or OmniVoice API
  and postprocesses them into final voice folders.
- `chatterbox/<language>-<speaker>/` contains Chatterbox MP3s.
- `omnivoice/<language>-<speaker>/` contains the matching OmniVoice MP3s.
- Each backend has eight languages (`pl`, `en`, `de`, `es`, `fr`, `it`, `pt`, `la`),
  two speakers (`florian`, `seraphina`), and 42 clips per voice.

Examples:

```text
chatterbox/en-seraphina/010.mp3
omnivoice/en-seraphina/010.mp3
```

The firmware filesystem image packages one selected voice directory, so MP3
paths on the device are generic root paths such as `/010.mp3` and `/020.mp3`.
Raw Chatterbox outputs are kept outside those packageable folders under
`raw/chatterbox/<voice-variant>/`, for example `raw/chatterbox/en-seraphina/010.mp3`, so they can be
inspected and reused for another cleanup pass without calling Chatterbox again.

## Sound themes

The audio image builder reads the [sound manifest](sound-themes/manifest.json).
Each theme has three mono 16-bit PCM WAV files at 24 kHz. The preview plays
the startup cue, two small beads and one large bead. The firmware build uses
only catalog metadata and decoder tables. The sounds live with the voice in
the existing audio partition. Installing an audio image replaces both.

Use `python3 build_audiofs.py pl-seraphina --themes default` for the three
presets, or `--themes 2,6,9` for a custom selection. Omitting the option
retains voice-only packaging. Each `toneNN.bin` starts with ASCII `SRT1`
and three little-endian uint32 frame counts (start, small, large), followed
by three byte-aligned IMA ADPCM streams at 24 kHz, low nibble first. Reset
the predictor and step index to zero before each cue.

The numeric IDs also identify saved preferences and BLE selections. Append new
IDs in order and keep existing IDs stable. Update the localized names in both
clients when adding a theme. The default is **Abendlicht** (ID 2).

| ID | Listen | English name |
| --- | --- | --- |
| 0 | [Kapellenglocke](sound-themes/kapellenglocke/preview.wav) | Chapel bell |
| 1 | [Olivenholz](sound-themes/olivenholz/preview.wav) | Olive wood |
| 2 | [Abendlicht](sound-themes/abendlicht/preview.wav) | Evening light |
| 3 | [Morgenstern](sound-themes/morgenstern/preview.wav) | Morning star |
| 4 | [Klosterharfe](sound-themes/klosterharfe/preview.wav) | Cloister harp |
| 5 | [Friedensklang](sound-themes/friedensklang/preview.wav) | Sound of peace |
| 6 | [Domorgel](sound-themes/domorgel/preview.wav) | Cathedral organ |
| 7 | [Quelle](sound-themes/quelle/preview.wav) | Spring |
| 8 | [Pilgerstab](sound-themes/pilgerstab/preview.wav) | Pilgrim’s staff |
| 9 | [Vesperflöte](sound-themes/vesperfloete/preview.wav) | Vespers flute |
| 10 | [Angelus](sound-themes/angelus/preview.wav) | Angelus |
| 11 | [Psalterium](sound-themes/psalterium/preview.wav) | Psaltery |

## Clip Map

| File | Prayer or text | Source text |
| --- | --- | --- |
| `010.mp3` | Apostles' Creed | `basic-prayer-texts.json`, key `010` |
| `020.mp3` | Our Father, first part | `basic-prayer-texts.json`, key `020` |
| `021.mp3` | Our Father, second part | `basic-prayer-texts.json`, key `021` |
| `030.mp3` | Hail Mary, first part | `basic-prayer-texts.json`, key `030` |
| `031.mp3` | Hail Mary, second part | `basic-prayer-texts.json`, key `031` |
| `032.mp3` | Sub tuum praesidium / Pod Twoją obronę | `basic-prayer-texts.json`, key `032` |
| `040.mp3` | Glory Be | `basic-prayer-texts.json`, key `040` |
| `050.mp3` | Fatima prayer | `basic-prayer-texts.json`, key `050` |
| `060.mp3` | Divine Mercy Chaplet: Eternal Father prayer | `basic-prayer-texts.json`, key `060` |
| `070.mp3` | Divine Mercy Chaplet: For the sake of His sorrowful Passion | `basic-prayer-texts.json`, key `070` |
| `071.mp3` | Divine Mercy Chaplet: have mercy response | `basic-prayer-texts.json`, key `071` |
| `080.mp3` | Divine Mercy Chaplet: Holy God prayer | `basic-prayer-texts.json`, key `080` |
| `090.mp3` | Divine Mercy Chaplet: Jesus, I trust in You, repeated three times | `basic-prayer-texts.json`, key `090` |
| `100.mp3` | Rosary of Peace: intention for Mary's victory | `basic-prayer-texts.json`, key `100` |
| `110.mp3` | Rosary of Peace: intention for Satan's defeat | `basic-prayer-texts.json`, key `110` |
| `120.mp3` | Rosary of Peace: intention for the triumph of Mary's Immaculate Heart | `basic-prayer-texts.json`, key `120` |
| `130.mp3` | Rosary of Peace: Queen of Peace invocation | `basic-prayer-texts.json`, key `130` |
| `mT1.mp3` | Joyful Mysteries set title | `audio-languages/<language>.json`, key `mT1` |
| `mT2.mp3` | Luminous Mysteries set title | `audio-languages/<language>.json`, key `mT2` |
| `mT3.mp3` | Sorrowful Mysteries set title | `audio-languages/<language>.json`, key `mT3` |
| `mT4.mp3` | Glorious Mysteries set title | `audio-languages/<language>.json`, key `mT4` |
| `mT5.mp3` | Divine Mercy Chaplet title | `audio-languages/<language>.json`, key `mT5` |
| `mXY.mp3` | Rosary mystery title, where `X` is mystery number `1`-`5` and `Y` is set `1` Joyful, `2` Luminous, `3` Sorrowful, or `4` Glorious | `audio-languages/<language>.json`, key `mXY`, with spoken prefixes from `mystery-prefix.json` |

Rosary of Peace display dashes mark audio-file boundaries. The intention plays
before the base prayer: groups 1–3 use `100.mp3`, groups 4–6 use `110.mp3`, and
all three beads in group 7 use `120.mp3`. The final Queen of Peace invocation
remains last, so the final bead plays `120.mp3`, `040.mp3`, then `130.mp3`.

The `032.mp3` Sub tuum praesidium texts follow the Vatican News prayer pages
for English, German, Spanish, French, Italian, and Portuguese; the Polish text
uses the form unified by the Polish Bishops' Conference on 2020-08-28; the
Latin text uses the Roman liturgical form.

## Generate Audio

The default API endpoint is `http://192.168.3.201:8004`.
Chatterbox API docs are available at `http://192.168.3.201:8004/docs`.

## Install Audio Tools

Generated MP3 cleanup uses `auto-editor` when it is installed and falls back to
`ffmpeg` otherwise. Install both tools before generating or rerunning cleanup:

```sh
brew install auto-editor ffmpeg
auto-editor --version
ffmpeg -version
```

If Homebrew reports a `ca-certificates` post-install warning, repair that with:

```sh
brew postinstall ca-certificates
```

Generate all English voice variants:

```sh
./generate_audio.py en
```

Generate selected voice variants:

```sh
./generate_audio.py en-florian en-seraphina
```

Regenerate selected clip IDs only:

```sh
./generate_audio.py en-seraphina --only 090
./generate_audio.py en --only 030 031
./generate_audio.py en --only mT1 m11
```

Use a different Chatterbox endpoint:

```sh
./generate_audio.py en-seraphina --api-url http://192.168.3.201:8004
```

Use a different audio-only language text directory:

```sh
./generate_audio.py en --audio-languages-dir ./audio-languages
```

Use a different replacement file:

```sh
./generate_audio.py en --replace-for-audio ./replace-for-audio.json
```

Use a different mystery prefix file:

```sh
./generate_audio.py en --mystery-prefix ./mystery-prefix.json
```

Disable generated-MP3 trailing silence trimming:

```sh
./generate_audio.py en --no-trim-trailing-silence
```

Generate raw Chatterbox files without writing final cleaned files:

```sh
./generate_audio.py en-seraphina --only 090 --raw-only
```

Rerun cleanup from existing raw files without calling Chatterbox:

```sh
./generate_audio.py en-seraphina --only 090 --clean-only
```

Use a specific postprocessing tool:

```sh
./generate_audio.py en-seraphina --clean-only --postprocess-tool auto-editor
./generate_audio.py en-seraphina --clean-only --postprocess-tool ffmpeg
```

For clips whose text is one identical sentence repeated, such as `090.mp3`,
the generator sends only one sentence to Chatterbox and assembles the final MP3
from repeated cleaned copies. This avoids TTS drift where Chatterbox adds or
omits a word while reading repeated text. The raw cache for such a clip contains
the single spoken source and a hidden repeat marker, so regenerate repeated clips
once without `--clean-only` after changing this behavior or changing their text.

## OmniVoice Settings

[OmniVoice](https://github.com/k2-fsa/OmniVoice) is an optional backend using the
upstream Gradio demo API. The default server is `http://192.168.3.201:8005`;
override it with `--api-url`. Chatterbox remains the default backend.
No additional Python packages are required. `ffmpeg` is required to convert
OmniVoice's WAV response to MP3, even with `--raw-only` or cleanup disabled.
The default is MP3 at **32 kbit/s constant bitrate, 24 kHz, mono** for both raw
and final OmniVoice output. Cleanup and repeated-prayer assembly retain this
profile. `ffprobe` (included with ffmpeg) checks final output so already matching
files are copied unchanged instead of encoded again. The committed OmniVoice
clips and the preview use this same profile.


Generate a female voice-design preview in a separate output directory:

```sh
./generate_audio.py en-seraphina --backend omnivoice \
  --omnivoice-mode design --omnivoice-gender female --only 090 \
  --output-dir build/omnivoice-preview
```

This writes `build/omnivoice-preview/omnivoice/en-seraphina/090.mp3`. The target selects
texts and the output folder; voice design does not reproduce the named
Chatterbox speaker. Design can vary between clips. Use cloning with a consistent
reference for a stable speaker across a prayer package:

```sh
./generate_audio.py en-seraphina --backend omnivoice \
  --reference-audio /path/to/reference.wav \
  --reference-text "The words spoken in the reference recording." \
  --only 090 --output-dir build/omnivoice-preview
```

Cloning is the default OmniVoice mode and requires a local reference file.
The reference is uploaded to the selected OmniVoice server once per variant.
Omit `--reference-text` to use the server's ASR, when available. Chatterbox
`predefined_voice_id` files are not automatically available on OmniVoice.

OmniVoice raw MP3s and repeat markers live in `raw/omnivoice/<language>-<speaker>/`;
Chatterbox keeps `raw/chatterbox/<language>-<speaker>/`. `--raw-dir` changes the cache root. Cleanup
and repeated-sentence assembly work with both backends. Rerun cleanup offline:

```sh
./generate_audio.py en-seraphina --backend omnivoice --clean-only \
  --only 090 --output-dir build/omnivoice-preview
```

Without `--output-dir`, generation writes to `<backend>/<language>-<speaker>/`
beside the text JSON. The `-omnivoice` suffix in public variant IDs is omitted
from the physical voice directory. Backend overrides select the matching backend
folder. For another OmniVoice package, add a new voice entry:

```json
"en-omnivoice": {
  "texts": "en",
  "language": "english",
  "voice": "OmniVoice reference voice",
  "backend": "omnivoice",
  "omnivoice": {
    "mode": "clone",
    "reference_audio": "raw/references/speaker.wav",
    "reference_text": "The words spoken in the reference recording.",
    "num_step": 32,
    "guidance_scale": 2.0,
    "speed": 1.0
  }
}
```

JSON reference paths are relative to `basic-prayer-texts.json`; CLI reference
paths are relative to the current directory. `./generate_audio.py en-omnivoice`
then selects OmniVoice automatically. `--backend` overrides per-voice settings.
The `omnivoice` object also accepts `language`, `duration`, `denoise`,
`preprocess_prompt`, `postprocess_output`, and cloning `instruct`. Design mode
accepts `gender`, `age`, `pitch`, `style`, `accent`, and `dialect`, using the
English labels from the server's dropdowns (for example `female` or `low pitch`).
Defaults come from the running server. Chatterbox sampling options are not sent
to OmniVoice; configure its generation options separately in `omnivoice`.

Language hints use the server's full language names. Existing `tts_language`
overrides are honored, including the Italian hint for Latin variants. An
unsupported language fails explicitly; set `omnivoice.language` to a supported
name or `Auto` to use server language detection.

Run the offline backend and generator regression tests:

```sh
python3 -m unittest discover -s tests -v
```

## Chatterbox Settings

Audio generation requires a running
[Chatterbox TTS](https://github.com/resemble-ai/chatterbox) service. This repo
uses the local Chatterbox HTTP API at `http://192.168.3.201:8004`; its API docs
are available at `http://192.168.3.201:8004/docs`.

Current voice variants use the German multilingual references
`de-DE-FlorianMultilingualNeural.wav` and
`de-DE-SeraphinaMultilingualNeural.wav`.

`generate_audio.py` calls the Chatterbox `/tts` endpoint and writes the returned
MP3 bytes to `raw/chatterbox/<voice-variant>/`. Unless `--raw-only` is used, it then
postprocesses that raw file into the selected final voice directory. For Polish,
German, English, Spanish, French, Italian, and Portuguese voices, it also reads
non-empty `mT1`..`mT5` and `m11`..`m55` mystery strings from
`audio-languages/<language>.json` and generates matching MP3 files such as `mT1.mp3`
and `m11.mp3`. That audio-only file is derived from the canonical `languages/`
submodule, but it strips display-only leading Roman numbering such as `I.` and
trailing whitespace or `-` characters before TTS. The canonical language
submodule remains unchanged for firmware and editor use.

When a clip consists of the same sentence repeated multiple times, the raw
Chatterbox request uses the sentence once. The cleaned single-sentence result is
then concatenated with `ffmpeg` to create the final repeated clip. This is used
for `090.mp3` in the current language sets.

For mystery title clips such as `m11.mp3`, `mystery-prefix.json` adds spoken
prefixes before TTS. Polish uses phrases such as `pierwsza tajemnica radosna`;
German uses phrases such as `erstes freudenreiches Geheimnis`; English uses
phrases such as `First Joyful Mystery`; Spanish uses phrases such as `primer
misterio gozoso`; French uses phrases such as `premier mystère joyeux`;
Portuguese uses phrases such as `primeiro mistério gozoso`; Italian uses phrases such as `primo mistero gaudioso`;
Latin uses phrases such as `primum mysterium gaudiosum`.

Latin base Rosary prayers in `basic-prayer-texts.json` use the Vatican
Compendium's Latin forms for the Apostles' Creed, Pater Noster, Ave Maria, and
Gloria Patri. Latin Rosary mystery titles are normalized from the
`languages/fixtures/la.js` submodule fixture, aligned with the Vatican
Compendium's Latin Rosary appendix. The Fatima prayer and Divine Mercy Chaplet
clips use common ecclesial Latin devotional forms because no single
Vatican-hosted Latin text is published in this repository as the canonical
approved form for those private-devotion prayers.

After language text is loaded and mystery prefixes are applied,
`replace-for-audio.json` applies ordered string replacements before the text is
sent to TTS. The file is scoped by language:

```json
{
  "pl": [
    { "from": "NMP", "to": "Najświętszej Maryi Panny" }
  ]
}
```

Every generated MP3 is postprocessed from raw into the final voice directory.
By default `--postprocess-tool auto` uses `auto-editor` when it is installed and
falls back to the legacy `ffmpeg` trimmer otherwise. The auto-editor cleanup uses
audio loudness detection with the configured threshold and keeps `0.15` seconds
of end margin by default. The ffmpeg fallback trims trailing low-level audio once
the tail is at least `0.5` seconds long, treats audio below `-30dB` as the
silence/noise floor, and also trims when that low-level tail is followed by up
to `0.75` seconds of generated ramp/noise. Tune this with
`--trim-silence-duration`, `--trim-silence-keep`, `--trim-silence-threshold`,
and `--trim-trailing-noise-window`.

The request uses these fixed generation options:

- `voice_mode`: `predefined`
- `output_format`: `mp3`
- `split_text`: `true`
- `stream`: `false`

Per-voice settings live in `basic-prayer-texts.json`. Current voices use slow,
neutral speech parameters:

- `temperature`: `0.25`
- `exaggeration`: `0.12`
- `cfg_weight`: `0.35`
- `speed_factor`: `1.0`
- `chunk_size`: `240`

Each voice variant selects its Chatterbox voice file through
`predefined_voice_id`, for example `de-DE-SeraphinaMultilingualNeural.wav`.

## Add A Voice Variant

Add a new entry under `voices` in `basic-prayer-texts.json`. The key should be
`language-voice`, for example `en-seraphina`, `es-florian`, or `en-john`.

Example:

```json
"en-seraphina": {
  "texts": "en",
  "language": "english",
  "voice": "Seraphina Multilingual",
  "predefined_voice_id": "de-DE-SeraphinaMultilingualNeural.wav",
  "temperature": 0.25,
  "exaggeration": 0.12,
  "cfg_weight": 0.35,
  "speed_factor": 1.0,
  "chunk_size": 240,
  "output_format": "mp3"
}
```

The generator expands a language key to all matching voice variants. For
example, `./generate_audio.py en` generates every `en-*` voice.

## Build Both Audio Sets

Every language has paired Chatterbox and OmniVoice variants. Existing IDs such as
`en-seraphina` select Chatterbox; `en-seraphina-omnivoice` selects the matching
OmniVoice clone. The OmniVoice configuration references `030.mp3` from the
matching Chatterbox voice and its transcript, so generate Chatterbox first when
starting from an empty checkout. The committed Chatterbox folders already
provide these references.

Generate or resume the full eight-language catalogue with the configured
backend for each voice:

```sh
./generate_audio.py pl en de es fr it pt la --skip-existing --postprocess-tool ffmpeg
node scripts/build-pages-data.mjs --site-dir=_site
```

`--skip-existing` preserves non-empty final MP3s (or raw MP3s with `--raw-only`).
Omit it, or remove a selected output first, when text or generation settings
change. For an individual set, pass its exact variant ID:

```sh
./generate_audio.py en-seraphina --skip-existing
./generate_audio.py en-seraphina-omnivoice --skip-existing
```

The page has an **Audio set** selector with **Chatterbox** and **OmniVoice**.
Switching sets preserves the selected language and speaker when available,
stops existing playback, and limits the voice list to the selected set. The
selection persists locally and in `?backend=chatterbox` or `?backend=omnivoice`
links alongside `lang`, `voice`, and `ui`. Old voice links continue to work.
Only variants with generated MP3s appear. Each manifest variant carries
`backend` and `speakerId`; published MP3 paths remain distinct between sets.
The Pages build copies `scripts/audio-selection.mjs` and all generated variant
folders under `chatterbox/` and `omnivoice/`.

Validate backend selection and generation:

```sh
python3 -m unittest discover -s tests -v
node --test tests/*.test.mjs
```

## Audio Preview Page

The repository includes a static GitHub Pages preview at `index.html`. It uses
the same visual style as the SmartRosary landing page and lets visitors select a
supported language, choose a voice variant, browse every generated MP3, and play
clips in the browser. Every clip shows its MP3 encoding: bitrate, sample rate,
and mono/stereo channels. These values are read from the actual preview file;
for variable-bitrate MP3s, the bitrate is the stream average. The default OmniVoice
preview and device encoding is `MP3 · 32 kb/s · 24 kHz · Mono`. Custom or older
files can still have other encoding parameters.

The Pages data builder requires `ffprobe`, included with `ffmpeg`
(`brew install ffmpeg` on macOS). CI installs it before building the site.
Each clip in `audio-data.json` has an `encoding` object with `codec`, `bitRate`
(bits per second), `sampleRate` (Hz), and `channels`. Missing or invalid encoding
metadata fails the build instead of publishing guessed values.

Build the preview data from the committed MP3 folders:

```sh
node scripts/build-pages-data.mjs
```

Prepare the exact public Pages payload locally:

```sh
node scripts/build-pages-data.mjs --site-dir=_site
```

The GitHub Actions workflow in `.github/workflows/pages.yml` runs the same build
on every push to `main` and deploys only the public preview files, generated
`audio-data.json`, and the supported MP3 voice directories to GitHub Pages.
The preview reads its displayed package version from `audio-package.json`. Keep
that version aligned with every item in the installer repository's
`audio/manifest.json` when publishing a new audio package release. This package
version is independent from the embedded `/audio-manifest.json` format version
used by firmware for MP3 durations.
Before the first deployment, enable GitHub Pages for this repository and set the
source to GitHub Actions in the repository Pages settings. Alternatively, add a
`PAGES_TOKEN` repository secret with Pages write permission so the workflow can
enable Pages automatically on its first run.

## Add A Language

Add a new text set under `texts`, then add one or more voice variants that point
to it. Use the `languages/` submodule for the matching canonical device
language definitions, and put any spoken-only normalized strings in
`audio-languages/` so firmware language text remains unchanged. Current
language keys include `en`, `de`, `pl`, `es`, `fr`, `it`, `pt`, and `la`.

The `language` field is sent to Chatterbox. Common language names such as
`polish`, `german`, `english`, `french`, `spanish`, `italian`, `portuguese`, and `latin` are mapped
to their API codes. A voice variant may set `tts_language` to override only the
Chatterbox language hint while keeping the public audio language metadata
unchanged; Latin uses the Italian TTS hint for ecclesiastical-style
pronunciation when the TTS service does not accept a native Latin hint.

## Firmware Packaging

The firmware repo selects the audio directory with `custom_audio_backend` and
`custom_audio_language` in
`platformio.ini`.

```ini
custom_audio_data_dir = /Users/lech/Projects/smartrosary/smartrosary-audio
custom_audio_backend = omnivoice
custom_audio_language = en-seraphina
```

Build the ESP32-S3 filesystem image from the firmware repo:

```sh
/Users/lech/.platformio/penv/bin/pio run -e esp32-s3-touch-amoled-1-75 -t buildfs
```

This creates `audio-rosary.bin` from the selected voice directory and flashes it
to the S3 `audio-rosary` partition when using `uploadfs`. Firmware build outputs keep
the image under the selected voice subdirectory, for example
`.pio/build/esp32-s3-touch-amoled-1-75/omnivoice/en-seraphina/audio-rosary.bin`.
The image also contains a generated `/audio-manifest.json` file (version `"1.1"`) with MP3
durations in milliseconds so firmware auto-play countdowns do not need to scan
MP3 frames at runtime.

## Standalone Audio Partition Image

`build_audiofs.py` creates the same kind of LittleFS image directly from this
audio repo. By default it packages `en-seraphina` using the ESP32-S3 `audio-rosary`
partition size, `0x134000` bytes. The separate S3 `audio-contemplation` space is
reserved for future content.
The standalone builder also embeds `/audio-manifest.json` (version `"1.1"`) with per-file MP3
durations in milliseconds.

Build the default image:

```sh
./build_audiofs.py
```

Build a specific voice variant:

```sh
./build_audiofs.py en-seraphina
./build_audiofs.py en-florian
./build_audiofs.py en-seraphina --backend omnivoice
# The public ID works too:
./build_audiofs.py en-seraphina-omnivoice
```

Write to a custom output path:

```sh
./build_audiofs.py en-seraphina -o audio-rosary.bin
```

The default output is:

```text
build/<backend>/<language>-<speaker>/audio-rosary.bin
```

The script uses the Python `littlefs` package. If the system Python does not
have it installed, the script automatically re-runs with PlatformIO's Python at
`~/.platformio/penv/bin/python`, which is the same environment used by the
firmware build.

OmniVoice generation, preview clips, and device images default to 32 kbit/s,
mono, 24 kHz so all 42 clips fit the existing `0x134000` partition. The shared
`audio_encoding.py` profile is also used after cleanup and repetition. Device
packaging copies matching files unchanged; older or custom MP3s are normalized
in temporary files, leaving their source files intact. Chatterbox clips are
packaged unchanged. The embedded
duration manifest describes the packaged clips and includes `id`, `backend`, and
`package_version` alongside the existing version `1.1` duration format.

## Installer Publication

The web installer pins this repository under `sources/smartrosary-audio` and
builds every configured voice during its site deployment. After committing and
pushing audio changes, update and stage that submodule pin in the installer,
then run its documented `scripts/build-site.mjs` build and regression checks.
The installer generates all binaries and `audio/manifest.json` in `dist/`, with
stable IDs, backend/speaker metadata, sizes, and SHA-256 hashes. Commit and push
the reviewed installer pin to publish the new content. Manual binary copying is
not required. Update the firmware audio submodule pin for matching firmware
content builds.

The standalone `scripts/export-installer-audio.py` remains available for legacy
consumers with an existing `audio/manifest.json`. It requires all configured
images in this repository's `build/` directory and copies them into that legacy
consumer's backend folders. It is not used by the submodule-based installer.

`replace-for-audio.json` remains shared by both synthesis backends and is applied
to mystery text after prefixes, before TTS. Reorganizing or packaging existing
clips does not regenerate speech or reapply text replacements.

## Web release

Use Node.js 22 or newer and npm. Install FFmpeg including ffprobe and use Python 3 for the tests. The build reuses committed audio.

```sh
npm ci
npm run build
npm test
python3 -m http.server 8080 --directory dist
```

Edit the TypeScript in `src/` and run `npm run compile` to refresh the checked-in browser entry for direct source hosting. The build checks that it matches and stages only public assets in `dist/`. The workflow runs on main pushes, v-prefixed tags, published releases and manual dispatch. GitHub Pages publishes the generated site.

## License and credits

Credit **SmartRosary and its contributors**. Noncommercial forks and changes are permitted with attribution. See [LICENSE](LICENSE) and [third-party credits and dependencies](README-LICENSES.md).
