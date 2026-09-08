#!/usr/bin/env python3
"""Export already-built backend audio images and their catalog to the installer."""
import argparse
import hashlib
import json
from pathlib import Path
import shutil
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from audio_layout import voice_directory


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('installer_dir', type=Path)
    args = parser.parse_args()
    installer = args.installer_dir.resolve()
    manifest_path = installer / 'audio/manifest.json'
    manifest = json.loads(manifest_path.read_text())
    old_items = manifest['items']
    config = json.loads((ROOT / 'basic-prayer-texts.json').read_text())
    version = json.loads((ROOT / 'audio-package.json').read_text())['version']
    names = {'de': 'Deutsch', 'en': 'English', 'es': 'Español', 'fr': 'Français',
             'it': 'Italiano', 'la': 'Latina', 'pl': 'Polski', 'pt': 'Português'}
    items, copies = [], []
    for voice_id, voice in sorted(config['voices'].items()):
        backend = voice.get('backend', 'chatterbox')
        directory = voice_directory(voice_id, backend)
        source = ROOT / 'build' / directory / 'audio-rosary.bin'
        size = source.stat().st_size
        if size != 0x134000:
            raise ValueError(f'{source}: expected a 0x134000-byte S3 audio partition')
        relative = Path('audio') / directory / source.name
        language = voice['texts']
        speaker = voice.get('speaker_id', directory.name.split('-', 1)[1])
        label = f"{names.get(language, language)} - {speaker.title()} · {'OmniVoice' if backend == 'omnivoice' else 'Chatterbox'}"
        items.append(dict(id=voice_id, backend=backend, speakerId=speaker, language=language,
                          voice=voice['voice'], label=label, version=version, path=relative.as_posix(),
                          size=size, sha256=hashlib.sha256(source.read_bytes()).hexdigest()))
        copies.append((source, installer / relative))
    # Validate every source before changing installer assets.
    for source, target in copies:
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(source, target)
    manifest.update(version=version, items=items)
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n')
    # Remove only the previous flat packages replaced by this export.
    ids = {item['id'] for item in items}
    for item in old_items:
        if item['id'] in ids and item['path'] == f"audio/{item['id']}/audio-rosary.bin":
            old = installer / item['path']
            old.unlink(missing_ok=True)
            if old.parent.is_dir() and not any(old.parent.iterdir()):
                old.parent.rmdir()
    print(f'Exported {len(items)} audio packages to {installer / "audio"}')


if __name__ == '__main__':
    main()
