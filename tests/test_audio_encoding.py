import json
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest
from unittest.mock import patch

from audio_encoding import write_omnivoice_mp3
import generate_audio as generator


def probe(path):
    return json.loads(subprocess.check_output([
        'ffprobe', '-v', 'error', '-select_streams', 'a:0', '-show_entries',
        'stream=codec_name,bit_rate,sample_rate,channels', '-of', 'json', str(path)
    ]))['streams'][0]


@unittest.skipUnless(shutil.which('ffmpeg') and shutil.which('ffprobe'), 'ffmpeg and ffprobe required')
class EncodingTests(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory()
        self.addCleanup(self.temporary.cleanup)
        self.root = Path(self.temporary.name)
        self.source = self.root / 'original.mp3'
        subprocess.run([
            'ffmpeg', '-v', 'error', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=0.3',
            '-af', 'apad=pad_dur=1', '-ac', '2', '-ar', '44100', '-codec:a', 'libmp3lame',
            '-q:a', '2', str(self.source)
        ], check=True)

    def assert_profile(self, path):
        self.assertEqual(probe(path), {'codec_name': 'mp3', 'bit_rate': '32000', 'sample_rate': '24000', 'channels': 1})

    def test_normalization_preserves_original_and_never_reencodes_matching_files(self):
        original = self.source.read_bytes()
        target = self.root / 'normalized.mp3'
        self.assertTrue(write_omnivoice_mp3(self.source, target))
        self.assert_profile(target)
        self.assertEqual(self.source.read_bytes(), original)
        encoded = target.read_bytes()
        self.assertFalse(write_omnivoice_mp3(target, target))
        copied = self.root / 'device.mp3'
        self.assertFalse(write_omnivoice_mp3(target, copied))
        self.assertEqual(target.read_bytes(), encoded)
        self.assertEqual(copied.read_bytes(), encoded)

    def test_all_cleanup_paths_and_repeated_prayers_keep_the_profile(self):
        raw = self.root / 'raw/omnivoice/en-test'
        raw.mkdir(parents=True)
        for tool in ('none', 'ffmpeg', 'auto-editor'):
            for repeated in (False, True):
                with self.subTest(tool=tool, repeated=repeated):
                    text = 'Example prayer.'
                    if repeated:
                        text = ' '.join([text] * 3)
                        generator.write_repeat_marker(raw / '.090.repeat.json', source_text='Example prayer.', repeat_count=3)
                    shutil.copyfile(self.source, raw / '090.mp3')
                    def auto_editor(source, target, **options):
                        shutil.copyfile(source, target)
                    with patch('generate_audio.run_auto_editor', side_effect=auto_editor):
                        generator.generate_variant(
                            'http://unused.invalid', self.root, 'en-test', {'language': 'english'}, {'090': text}, {'090'},
                            raw_root=self.root / 'raw', backend='omnivoice', clean_only=True, raw_only=False,
                            postprocess_tool=tool, auto_editor='auto-editor', ffmpeg='ffmpeg',
                            trim_duration=0.5, trim_keep=0.15, trim_threshold='-30dB', trim_trailing_noise_window=0.75
                        )
                    self.assert_profile(self.root / 'omnivoice/en-test/090.mp3')

    def test_failed_conversion_leaves_existing_output_intact(self):
        target = self.root / 'existing.mp3'
        target.write_bytes(b'previous content')
        with self.assertRaises(FileNotFoundError):
            write_omnivoice_mp3(self.source, target, ffmpeg=str(self.root / 'missing-ffmpeg'))
        self.assertEqual(target.read_bytes(), b'previous content')


if __name__ == '__main__':
    unittest.main()
