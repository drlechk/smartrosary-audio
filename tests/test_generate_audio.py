import io
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import generate_audio as generator
from omnivoice_tts import OmniVoiceClient


def response(value):
    return io.BytesIO(json.dumps(value).encode())


def api_info():
    common = [('ns', 32), ('gs', 2.0), ('dn', True), ('sp', 1.0), ('du', None), ('pp', True), ('po', True)]
    endpoints = {}
    for endpoint, fields in {
        '/_clone_fn': [('ref_aud', None), ('ref_text', None), ('instruct', None)] + common,
        '/_design_fn': common + [(f'param_{i}', 'Auto') for i in range(9, 15)],
    }.items():
        parameters = []
        for name, default in [('text', None), ('lang', 'Auto')] + fields:
            choices = {'lang': ['Auto', 'English', 'Italian', 'Polish'], 'param_9': ['Auto', 'Male / 男', 'Female / 女']}.get(name)
            parameters.append({'parameter_name': name, 'parameter_default': default,
                               'parameter_has_default': default is not None,
                               'type': {'enum': choices} if choices else {}})
        endpoints[endpoint] = {'parameters': parameters}
    return {'named_endpoints': endpoints}


class OmniVoiceTests(unittest.TestCase):
    def client(self, settings=None, language='english'):
        return OmniVoiceClient('http://tts.test:8005/', settings or {'mode': 'design'}, language, root=Path('/tmp'), ffmpeg='ffmpeg')

    @patch('omnivoice_tts.shutil.which', return_value='/usr/bin/ffmpeg')
    @patch('omnivoice_tts.urlopen')
    def test_design_protocol_and_conversion(self, http, _which):
        http.side_effect = [response(api_info()), response({'event_id': 'abc'}),
                            io.BytesIO(b'event: heartbeat\ndata: null\n\nevent: complete\ndata: [{"path":"/tmp/audio test.wav","url":"http://localhost/wrong"},"Done."]\n\n'),
                            io.BytesIO(b'WAV bytes')]
        def convert(command, **kwargs):
            self.assertEqual(Path(command[command.index('-i') + 1]).read_bytes(), b'WAV bytes')
            self.assertEqual(command[command.index('-b:a') + 1], '32k')
            self.assertEqual(command[command.index('-ar') + 1], '24000')
            self.assertEqual(command[command.index('-ac') + 1], '1')
            Path(command[-1]).write_bytes(b'MP3 bytes')
        with patch('omnivoice_tts.subprocess.run', side_effect=convert):
            result = self.client({'mode': 'design', 'gender': 'female', 'speed': 0.9}).generate('Jesus, I trust in You.')
        self.assertEqual(result, b'MP3 bytes')
        request = http.call_args_list[1].args[0]
        data = json.loads(request.data)['data']
        self.assertEqual(data[:9], ['Jesus, I trust in You.', 'English', 32, 2.0, True, 0.9, None, True, True])
        self.assertEqual(data[9], 'Female / 女')
        self.assertEqual(http.call_args_list[-1].args[0], 'http://tts.test:8005/gradio_api/file=/tmp/audio%20test.wav')

    @patch('omnivoice_tts.shutil.which', return_value='/usr/bin/ffmpeg')
    @patch('omnivoice_tts.urlopen')
    def test_clone_uploads_reference_and_preserves_transcript(self, http, _which):
        http.side_effect = [response(api_info()), response(['/tmp/upload/ref.wav'])]
        with tempfile.TemporaryDirectory() as directory:
            reference = Path(directory) / 'reference.wav'
            reference.write_bytes(b'local reference')
            client = self.client({'reference_audio': str(reference), 'reference_text': 'Reference words.'})
        self.assertEqual(client.endpoint, '/_clone_fn')
        self.assertEqual(client.values['ref_text'], 'Reference words.')
        self.assertEqual(client.values['ref_aud']['path'], '/tmp/upload/ref.wav')
        self.assertIn(b'local reference', http.call_args_list[1].args[0].data)

    @patch('omnivoice_tts.shutil.which', return_value='/usr/bin/ffmpeg')
    @patch('omnivoice_tts.urlopen')
    def test_errors_never_become_audio(self, http, _which):
        for events, message in [(b'event: error\ndata: "GPU failed"\n\n', 'GPU failed'),
                                (b'event: complete\ndata: [null,"Error: inference failed"]\n\n', 'inference failed'),
                                (b'', 'no audio')]:
            with self.subTest(events=events):
                http.side_effect = [response(api_info()), response({'event_id': 'abc'}), io.BytesIO(events)]
                with self.assertRaisesRegex(RuntimeError, message):
                    self.client().generate('Test')

    @patch('omnivoice_tts.shutil.which', return_value='/usr/bin/ffmpeg')
    @patch('omnivoice_tts.urlopen')
    def test_missing_reference_and_unsupported_language(self, http, _which):
        with self.assertRaisesRegex(ValueError, 'requires --reference-audio'):
            self.client({'mode': 'clone'})
        http.assert_not_called()
        http.return_value = response(api_info())
        with self.assertRaisesRegex(ValueError, 'unavailable'):
            self.client(language='latin')

    @patch('omnivoice_tts.shutil.which', return_value=None)
    def test_conversion_tool_required_even_for_raw(self, _which):
        with self.assertRaisesRegex(RuntimeError, 'requires ffmpeg'):
            self.client()


class GeneratorTests(unittest.TestCase):
    def generate(self, root, **options):
        defaults = dict(raw_root=root / 'raw', clean_only=False, raw_only=True,
                        postprocess_tool='none', auto_editor='auto-editor', ffmpeg='ffmpeg',
                        trim_duration=0.5, trim_keep=0.15, trim_threshold='-30dB', trim_trailing_noise_window=0.75)
        defaults.update(options)
        generator.generate_variant('http://tts.test', root, 'en-test',
                                   {'language': 'english', 'predefined_voice_id': 'voice.wav'},
                                   {'090': 'Jesus, I trust in You. Jesus, I trust in You. Jesus, I trust in You.'},
                                   {'090'}, **defaults)

    @patch('generate_audio.post_tts', return_value=b'mp3')
    def test_chatterbox_default_and_repeat_cache(self, post):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            self.generate(root)
            payload = post.call_args.args[1]
            self.assertEqual(payload['text'], 'Jesus, I trust in You.')
            self.assertEqual(payload['predefined_voice_id'], 'voice.wav')
            self.assertEqual(payload['language'], 'en')
            marker = json.loads((root / 'raw/chatterbox/en-test/.090.repeat.json').read_text())
            self.assertEqual(marker['repeat_count'], 3)

    @patch('generate_audio.OmniVoiceClient')
    @patch('generate_audio.post_tts')
    @patch('generate_audio.postprocess_repeated_audio')
    @patch('generate_audio.write_omnivoice_mp3')
    def test_omnivoice_repeat_cleanup_is_offline(self, encode, cleanup, chatterbox, client):
        client.return_value.generate.return_value = b'mp3'
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            self.generate(root, backend='omnivoice')
            client.return_value.generate.assert_called_once_with('Jesus, I trust in You.')
            client.reset_mock()
            self.generate(root, backend='omnivoice', clean_only=True, raw_only=False)
            client.assert_not_called()
            chatterbox.assert_not_called()
            self.assertEqual(cleanup.call_args.kwargs['repeat_count'], 3)
            self.assertEqual(cleanup.call_args.kwargs['mp3_options'], generator.OMNIVOICE_MP3_OPTIONS)
            encode.assert_called_once()

class ResumeTests(unittest.TestCase):
    generate = GeneratorTests.generate
    @patch('generate_audio.OmniVoiceClient')
    @patch('generate_audio.post_tts')
    def test_resume_does_not_contact_server_or_overwrite_existing_audio(self, chatterbox, client):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            target = root / 'omnivoice/en-test/090.mp3'
            target.parent.mkdir(parents=True)
            target.write_bytes(b'existing audio')
            self.generate(root, backend='omnivoice', skip_existing=True, raw_only=False)
            self.assertEqual(target.read_bytes(), b'existing audio')
            client.assert_not_called()
            chatterbox.assert_not_called()

    @patch('generate_audio.OmniVoiceClient')
    def test_resume_regenerates_empty_audio(self, client):
        client.return_value.generate.return_value = b'regenerated audio'
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            target = root / 'raw/omnivoice/en-test/090.mp3'
            target.parent.mkdir(parents=True)
            target.touch()
            self.generate(root, backend='omnivoice', skip_existing=True)
            self.assertEqual(target.read_bytes(), b'regenerated audio')
            client.return_value.generate.assert_called_once()
