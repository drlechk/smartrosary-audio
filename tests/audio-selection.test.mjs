import test from 'node:test';
import assert from 'node:assert/strict';
import { selectAudio } from '../scripts/audio-selection.mjs';

const voice = (language, speaker, backend) => ({
  id: `${language}-${speaker}${backend === 'omnivoice' ? '-omnivoice' : ''}`,
  backend, speakerId: speaker, clips: [{ file: `${backend}/${language}-${speaker}/010.mp3` }]
});
const data = { languages: ['pl', 'en'].map((code) => ({ code, variants: ['chatterbox', 'omnivoice'].flatMap((backend) => ['florian', 'seraphina'].map((speaker) => voice(code, speaker, backend))) })) };

test('backend switching preserves language and speaker, and isolates clip paths', () => {
  const result = selectAudio(data, { backend: 'omnivoice', language: 'en', voice: 'en-seraphina' });
  assert.equal(result.variant.id, 'en-seraphina-omnivoice');
  assert.deepEqual(result.variants.map((v) => v.backend), ['omnivoice', 'omnivoice']);
  assert.match(result.variant.clips[0].file, /^omnivoice\//);
  assert.equal(selectAudio(data, { backend: 'chatterbox', language: 'en', voice: result.variant.id }).variant.id, 'en-seraphina');
});

test('changing languages preserves backend and speaker', () => {
  assert.equal(selectAudio(data, { backend: 'omnivoice', language: 'pl', voice: 'en-seraphina-omnivoice' }).variant.id, 'pl-seraphina-omnivoice');
});

test('voice deep links infer the matching backend', () => {
  assert.equal(selectAudio(data, { language: 'en', voice: 'en-florian-omnivoice' }).backend, 'omnivoice');
});

test('stale selections fall back to an available set', () => {
  const result = selectAudio(data, { backend: 'unknown', language: 'xx', voice: 'removed' });
  assert.equal(result.backend, 'chatterbox');
  assert.equal(result.language.code, 'pl');
  assert.equal(result.variant.id, 'pl-florian');
});

test('backend languages are filtered without leaking another backend', () => {
  const partial = { languages: [data.languages[0], { code: 'en', variants: [voice('en', 'florian', 'chatterbox')] }] };
  const result = selectAudio(partial, { backend: 'omnivoice', language: 'en' });
  assert.deepEqual(result.languages.map((l) => l.code), ['pl']);
  assert.equal(result.variant.backend, 'omnivoice');
});

test('legacy manifests default to Chatterbox and empty manifests fail clearly', () => {
  assert.equal(selectAudio({ languages: [{ code: 'en', variants: [{ id: 'en-florian' }] }] }).backend, 'chatterbox');
  assert.throws(() => selectAudio({ languages: [] }), /No audio sets/);
});
