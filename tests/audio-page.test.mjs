import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { selectAudio } from '../scripts/audio-selection.mjs';

// Exercise the page's actual event wiring without depending on a connected browser.
const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const script = html.match(/<script type="module">([\s\S]*?)<\/script>/)[1]
  .replace(/import \{ selectAudio \} from '[^']+';/, '');

async function loadPage(search, includeEncoding = true) {
  const nodes = new Map();
  let pauses = 0;
  const audio = {
    duration: 65, dataset: { bytes: '100' }, nextElementSibling: { textContent: '' }, listeners: {},
    pause() { pauses++; }, addEventListener(event, handler) { this.listeners[event] = handler; }
  };
  function node(id) {
    if (!nodes.has(id)) nodes.set(id, {
      value: '', innerHTML: '', textContent: '', listeners: {},
      classList: { add() {} }, setAttribute() {},
      addEventListener(event, handler) { this.listeners[event] = handler; },
      querySelectorAll() { return id === 'clipList' ? [audio] : []; }
    });
    return nodes.get(id);
  }
  const data = { languages: ['pl', 'en'].map((code) => ({
    code, name: code.toUpperCase(), variants: ['chatterbox', 'omnivoice'].flatMap((backend) =>
      ['florian', 'seraphina'].map((speakerId) => ({
        id: `${code}-${speakerId}${backend === 'omnivoice' ? '-omnivoice' : ''}`,
        voice: speakerId, speakerId, backend, version: '1.4', clipCount: 1,
        clips: [{ id: '010', file: `${backend}/${code}-${speakerId}/010.mp3`, title: 'Creed', text: 'Test prayer', group: 'Rosary', bytes: 100,
          ...(includeEncoding ? { encoding: { codec: 'mp3', bitRate: backend === 'omnivoice' ? 67557 : 32000, sampleRate: 24000, channels: 1 } } : {}) } ]
      })))
  })) };
  const stored = new Map();
  let url;
  const context = vm.createContext({
    selectAudio, URLSearchParams, Map, Date,
    location: { search, pathname: '/' },
    history: { replaceState(_state, _unused, value) { url = value; } },
    localStorage: { getItem: (key) => stored.get(key), setItem: (key, value) => stored.set(key, value) },
    document: { getElementById: node, querySelector: () => null, querySelectorAll: () => [], documentElement: {}, lastModified: '2026-09-08' },
    fetch: async () => ({ ok: true, json: async () => data })
  });
  vm.runInContext(script, context);
  await new Promise(setImmediate);
  return { node, stored, audio, url: () => url, pauses: () => pauses };
}

test('page switches backend, speaker, language, URL and playback together', async () => {
  const page = await loadPage('?ui=en&lang=en&voice=en-seraphina');
  assert.equal(page.node('error').textContent, '');
  assert.equal(page.node('backendControl').value, 'chatterbox');
  assert.match(page.node('clipList').innerHTML, /src="chatterbox\/en-seraphina\/010.mp3"/);
  page.node('backendControl').listeners.change({ target: { value: 'omnivoice' } });
  assert.equal(page.node('voiceControl').value, 'en-seraphina-omnivoice');
  assert.match(page.node('clipList').innerHTML, /src="omnivoice\/en-seraphina\/010.mp3"/);
  assert.match(page.url(), /backend=omnivoice/);
  assert.equal(page.stored.get('smartrosaryAudioBackend'), 'omnivoice');
  page.node('languageControl').listeners.change({ target: { value: 'pl' } });
  assert.equal(page.node('voiceControl').value, 'pl-seraphina-omnivoice');
  assert.equal(page.node('language').value, 'en');
  assert.ok(page.pauses() >= 3);
});

test('OmniVoice deep link renders its audio on the first load', async () => {
  const page = await loadPage('?lang=pl&voice=pl-florian-omnivoice');
  assert.equal(page.node('backendControl').value, 'omnivoice');
  assert.match(page.node('clipList').innerHTML, /src="omnivoice\/pl-florian\/010.mp3"/);
});


test('encoding follows the selected source and survives loaded duration metadata', async () => {
  const page = await loadPage('?ui=en&lang=en&voice=en-seraphina');
  assert.match(page.node('clipList').innerHTML, /MP3 · 32 kb\/s · 24 kHz · Mono/);
  page.node('backendControl').listeners.change({ target: { value: 'omnivoice' } });
  assert.match(page.node('clipList').innerHTML, /MP3 · 67.6 kb\/s · 24 kHz · Mono/);
  assert.match(page.node('clipList').innerHTML, /class="clip-meta">100 B<\/p>\s*<p class="clip-meta clip-encoding"/);
  page.audio.listeners.loadedmetadata();
  assert.equal(page.audio.nextElementSibling.textContent, '1:05 · 100 B');
  assert.match(page.node('clipList').innerHTML, /MP3 · 67.6 kb\/s · 24 kHz · Mono/);
});

test('older manifests still render without invented encoding values', async () => {
  const page = await loadPage('?ui=en&lang=en&voice=en-seraphina', false);
  assert.equal(page.node('error').textContent, '');
  assert.doesNotMatch(page.node('clipList').innerHTML, /class="clip-meta clip-encoding"/);
});
