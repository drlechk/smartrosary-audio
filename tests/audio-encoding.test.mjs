import assert from 'node:assert/strict';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { parseEncoding, readAudioEncoding } from '../scripts/audio-encoding.mjs';

const fixture = name => fileURLToPath(new URL(`../${name}`, import.meta.url));

test('normalizes numeric MP3 encoding fields without guessing defaults', () => {
  assert.deepEqual(parseEncoding({ streams: [{ codec_name: 'mp3', bit_rate: '128000', sample_rate: '44100', channels: 2 }] }),
    { codec: 'mp3', bitRate: 128000, sampleRate: 44100, channels: 2 });
  for (const probe of [{}, { streams: [] }, { streams: [{ codec_name: 'mp3' }] },
    { streams: [{ codec_name: 'aac', bit_rate: '32000', sample_rate: '24000', channels: 1 }] }]) {
    assert.throws(() => parseEncoding(probe), /invalid MP3 encoding metadata/);
  }
});

test('reads actual Chatterbox and OmniVoice source encodings', async () => {
  const chatterbox = await readAudioEncoding(fixture('chatterbox/pl-seraphina/010.mp3'));
  assert.deepEqual(chatterbox, { codec: 'mp3', bitRate: 32000, sampleRate: 24000, channels: 1 });
  const omnivoice = await readAudioEncoding(fixture('omnivoice/pl-seraphina/010.mp3'));
  assert.equal(omnivoice.codec, 'mp3');
  assert.equal(omnivoice.sampleRate, 24000);
  assert.equal(omnivoice.channels, 1);
  assert.ok(omnivoice.bitRate > chatterbox.bitRate, 'show source encoding rather than the 32 kbit/s device encoding');
});

test('missing files fail explicitly instead of publishing placeholder encoding', async () => {
  await assert.rejects(readAudioEncoding(fixture('missing.mp3')), /Cannot read MP3 encoding/);
});
