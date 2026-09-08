"""Client for the upstream OmniVoice Gradio demo (Python standard library only)."""
from __future__ import annotations

from audio_encoding import OMNIVOICE_MP3_OPTIONS

import json
import shutil
import subprocess
import tempfile
import time
import uuid
from pathlib import Path
from urllib.parse import quote
from urllib.request import Request, urlopen

DEFAULT_OMNIVOICE_URL = "http://192.168.3.201:8005"


class OmniVoiceClient:
    def __init__(self, api_url: str, settings: dict, language: str, *, root: Path, ffmpeg: str):
        self.base = api_url.rstrip('/') + '/gradio_api'
        self.settings = settings
        self.ffmpeg = shutil.which(ffmpeg)
        if not self.ffmpeg:
            raise RuntimeError('OmniVoice requires ffmpeg to convert WAV output to MP3, including --raw-only')
        mode = settings.get('mode', 'clone')
        if mode not in ('clone', 'design'):
            raise ValueError('OmniVoice mode must be clone or design')
        self.endpoint = '/_clone_fn' if mode == 'clone' else '/_design_fn'
        reference = settings.get('reference_audio')
        if mode == 'clone':
            if not reference:
                raise ValueError('OmniVoice cloning requires --reference-audio or omnivoice.reference_audio; use --omnivoice-mode design for a generated voice')
            reference = Path(reference).expanduser()
            if not reference.is_absolute():
                reference = root / reference
            if not reference.is_file():
                raise FileNotFoundError(f'OmniVoice reference audio not found: {reference}')
        info = self._json('/info')
        self.parameters = info.get('named_endpoints', {}).get(self.endpoint, {}).get('parameters')
        if not self.parameters:
            raise RuntimeError(f'OmniVoice server does not expose {self.endpoint}; expected the upstream Gradio demo')
        self.values = {
            'ref_text': settings.get('reference_text', ''),
            'instruct': settings.get('instruct', ''),
            'du': None,
        }
        # Match the server language dropdown, including its spelling/capitalization.
        lang_parameter = next(p for p in self.parameters if p['parameter_name'] == 'lang')
        languages = lang_parameter.get('type', {}).get('enum', [])
        requested = settings.get('language', language)
        self.values['lang'] = next((v for v in languages if v.casefold() == requested.casefold()), None)
        if self.values['lang'] is None:
            raise ValueError(f'OmniVoice language {requested!r} is unavailable; set omnivoice.language to a supported name or Auto')
        for option, parameter in {
            'num_step': 'ns', 'guidance_scale': 'gs', 'denoise': 'dn',
            'speed': 'sp', 'duration': 'du', 'preprocess_prompt': 'pp',
            'postprocess_output': 'po', 'gender': 'param_9', 'age': 'param_10',
            'pitch': 'param_11', 'style': 'param_12', 'accent': 'param_13',
            'dialect': 'param_14',
        }.items():
            if option in settings:
                self.values[parameter] = settings[option]
        # Accept English dropdown labels without requiring the bilingual UI suffix.
        for p in self.parameters:
            name = p['parameter_name']
            choices = p.get('type', {}).get('enum')
            if name in self.values and choices:
                value = self.values[name]
                match = next((c for c in choices if str(value).casefold() in (c.casefold(), c.split(' / ')[0].casefold())), None)
                if match is None:
                    raise ValueError(f'Unsupported OmniVoice {name}: {value!r}')
                self.values[name] = match
        if mode == 'clone':
            self.values['ref_aud'] = self._upload(reference)

    def _json(self, path: str, payload: dict | None = None):
        data = None if payload is None else json.dumps(payload, ensure_ascii=False).encode('utf-8')
        request = Request(self.base + path, data=data, headers={'Content-Type': 'application/json'})
        with urlopen(request, timeout=600) as response:
            return json.load(response)

    def _upload(self, path: Path) -> dict:
        boundary = 'omnivoice-' + uuid.uuid4().hex
        # Use a fixed multipart filename; local paths never become multipart headers.
        body = (f'--{boundary}\r\nContent-Disposition: form-data; name="files"; filename="reference{path.suffix}"\r\n'
                'Content-Type: application/octet-stream\r\n\r\n').encode() + path.read_bytes() + f'\r\n--{boundary}--\r\n'.encode()
        request = Request(self.base + '/upload', data=body, headers={'Content-Type': f'multipart/form-data; boundary={boundary}'})
        with urlopen(request, timeout=600) as response:
            paths = json.load(response)
        if not isinstance(paths, list) or not paths or not isinstance(paths[0], str):
            raise RuntimeError('OmniVoice reference upload returned no file')
        return {'path': paths[0], 'meta': {'_type': 'gradio.FileData'}}

    def generate(self, text: str) -> bytes:
        values = {**self.values, 'text': text}
        data = []
        for p in self.parameters:
            name = p['parameter_name']
            if name in values:
                data.append(values[name])
            elif p.get('parameter_has_default'):
                data.append(p.get('parameter_default'))
            else:
                raise RuntimeError(f'Unsupported required OmniVoice parameter: {name}')
        job = self._json('/call' + self.endpoint, {'data': data})
        if not isinstance(job, dict) or not isinstance(job.get('event_id'), str):
            raise RuntimeError('OmniVoice did not return a generation event ID')
        url = self.base + '/call' + self.endpoint + '/' + quote(job['event_id'], safe='')
        result = None
        deadline = time.monotonic() + 600
        with urlopen(url, timeout=600) as response:
            event, lines = '', []
            for raw in response:
                if time.monotonic() > deadline:
                    raise RuntimeError('OmniVoice generation timed out after 600 seconds')
                line = raw.decode('utf-8').rstrip('\r\n')
                if line.startswith('event:'):
                    event = line[6:].strip()
                elif line.startswith('data:'):
                    lines.append(line[5:].lstrip())
                elif not line:
                    if event == 'error':
                        raise RuntimeError('OmniVoice generation failed: ' + '\n'.join(lines))
                    if event == 'complete':
                        result = json.loads('\n'.join(lines))
                        break
                    event, lines = '', []
        if not isinstance(result, list) or not result or not isinstance(result[0], dict) or not result[0].get('path'):
            raise RuntimeError(f'OmniVoice returned no audio: {result!r}')
        # Fetch from the selected instance, even when Gradio advertises a localhost URL.
        with urlopen(self.base + '/file=' + quote(result[0]['path'], safe='/'), timeout=600) as response:
            audio = response.read()
        with tempfile.TemporaryDirectory(prefix='omnivoice-') as directory:
            source, target = Path(directory) / 'source.wav', Path(directory) / 'output.mp3'
            source.write_bytes(audio)
            subprocess.run([self.ffmpeg, '-hide_banner', '-loglevel', 'error', '-y', '-i', str(source),
                            '-vn', *OMNIVOICE_MP3_OPTIONS, str(target)], check=True)
            if not target.exists() or not target.stat().st_size:
                raise RuntimeError('OmniVoice MP3 conversion produced no audio')
            return target.read_bytes()
