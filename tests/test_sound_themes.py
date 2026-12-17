import json
from pathlib import Path
import unittest
import wave


class SoundThemesTest(unittest.TestCase):
    def test_catalog(self):
        root = Path(__file__).resolve().parents[1] / 'sound-themes'
        catalog = json.loads((root / 'manifest.json').read_text())
        self.assertEqual(catalog['version'], 1)
        self.assertEqual(catalog['sampleRate'], 24000)
        themes = catalog['themes']
        self.assertEqual(themes[catalog['defaultTheme']]['names']['de'], 'Abendlicht')
        used = set()
        for index, theme in enumerate(themes):
            self.assertEqual(theme['id'], index)
            for lang in ('de', 'en', 'pl', 'it', 'es', 'fr', 'pt'):
                self.assertTrue(theme['names'][lang].strip())
            clips = {}
            for role in ('start', 'small', 'large', 'preview'):
                path = root / theme[role]
                self.assertNotIn(path, used)
                used.add(path)
                with wave.open(str(path), 'rb') as wav:
                    self.assertEqual(wav.getparams()[:3], (1, 2, catalog['sampleRate']))
                    data = wav.readframes(wav.getnframes())
                    self.assertEqual(len(data), 2 * wav.getnframes())
                    self.assertTrue(any(data))
                    clips[role] = data
            for role in ('start','small','large'):
                self.assertIn(clips[role], clips['preview'], theme[role])
        self.assertEqual(used, set(root.rglob('*.wav')))
