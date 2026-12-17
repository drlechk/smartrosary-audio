"""Pack the pinned audio catalog into individual LittleFS files for speaker-equipped boards."""
import json
from pathlib import Path
import struct
import wave

# IMA ADPCM, low nibble first. Each cue starts from predictor/index zero.
STEPS = (7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31,
         34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88, 97, 107, 118, 130,
         143, 157, 173, 190, 209, 230, 253, 279, 307, 337, 371, 408, 449,
         494, 544, 598, 658, 724, 796, 876, 963, 1060, 1166, 1282, 1411,
         1552, 1707, 1878, 2066, 2272, 2499, 2749, 3024, 3327, 3660, 4026,
         4428, 4871, 5358, 5894, 6484, 7132, 7845, 8630, 9493, 10442, 11487,
         12635, 13899, 15289, 16818, 18500, 20350, 22385, 24623, 27086, 29794, 32767)
ADJUST = (-1, -1, -1, -1, 2, 4, 6, 8)


def encode(pcm):
    packed = bytearray((len(pcm) + 2) // 4)
    predictor = index = 0
    for i, (sample,) in enumerate(struct.iter_unpack('<h', pcm)):
        diff = abs(sample - predictor)
        step = STEPS[index]
        code = 8 if sample < predictor else 0
        delta = step >> 3
        for bit in (4, 2, 1):
            if diff >= step:
                code |= bit
                delta += step
                diff -= step
            step >>= 1
        predictor = max(-32768, min(32767, predictor + (-delta if code & 8 else delta)))
        index = max(0, min(88, index + ADJUST[code & 7]))
        packed[i // 2] |= code << (4 * (i % 2))
    return packed



def catalog(root):
    data = json.loads((root / 'manifest.json').read_text())
    if data['version'] != 1 or data['sampleRate'] != 24000:
        raise ValueError('Unsupported sound theme catalog')
    themes = data['themes']
    if not 0 < len(themes) <= 31 or any(t['id'] != i for i,t in enumerate(themes)):
        raise ValueError('Expected consecutive sound theme IDs from zero')
    defaults = data['preselected']
    if not set(defaults) <= set(range(len(themes))) or data['defaultTheme'] not in defaults:
        raise ValueError('Invalid default themes')
    return data


def pack(root, theme):
    frames = []
    clips = []
    for cue in ('start', 'small', 'large'):
        path = (root / theme[cue]).resolve()
        if root.resolve() not in path.parents or path.suffix != '.wav':
            raise ValueError(f'Invalid cue path: {path}')
        with wave.open(str(path), 'rb') as wav:
            length = wav.getnframes()
            if wav.getparams()[:3] != (1, 2, 24000) or not 0 < length <= 48000:
                raise ValueError(f'{path} must be 24 kHz mono PCM16, max 2 seconds')
            pcm = wav.readframes(length)
            if len(pcm) != length * 2:
                raise ValueError(f'Truncated sound cue: {path}')
        frames.append(length)
        clips.append(encode(pcm))
    return struct.pack('<4sIII', b'SRT1', *frames) + b''.join(clips)


def install(fs, root, selection):
    data = catalog(root)
    ids = data['preselected'] if selection == 'default' else [int(i) for i in selection.split(',')]
    if len(set(ids)) != len(ids) or not set(ids) <= set(range(len(data['themes']))):
        raise ValueError('Invalid sound theme selection')
    for i in ids:
        payload = pack(root, data['themes'][i])
        with fs.open(f'/tone{i:02}.bin', 'wb') as file:
            if file.write(payload) != len(payload):
                raise ValueError('Incomplete sound theme')
    if fs.block_count - fs.used_block_count < 2:
        raise ValueError('Not enough space for selected sound themes')
    return len(ids)
