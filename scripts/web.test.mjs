import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import { Script } from 'node:vm';

test('release includes the theme, license, local dependencies and all entry points', () => {
  new Script(readFileSync('dist/design/site.js','utf8'));
  for (const name of ['LICENSE','README-LICENSES.md','design/base.css']) assert.ok(existsSync('dist/'+name),name);
  for (const name of ["index.html"]) {
    const file = join('dist',name);
    const html = readFileSync(file,'utf8');
    assert.match(html,/design\/site\.js/);
    assert.match(html,/id="sr-mode"/);
    assert.ok(html.includes('sr-home" href="https://drlechk.github.io/smartrosary/" aria-label="Smart Rosary"'),name);
    for(const [,url] of html.matchAll(/<(?:script|img|link)\b[^>]*?\s(?:src|href)="([^"]+)"/g)) {
      if (/^(?:https?:|data:|\/\/|#|\$)/.test(url)) continue;
      const path = normalize(join(dirname(file),url.split('?')[0]));
      assert.ok(path.startsWith('dist/') && existsSync(path),path);
    }
  }
});

import { build } from 'esbuild';
import { runInNewContext } from 'node:vm';

async function themeHarness({ systemDark = false, saved, blocked = false } = {}) {
  const bundle = await build({
    entryPoints: ['src/theme.ts'], write: false, format: 'iife', globalName: 'theme'
  });
  const button = new EventTarget();
  button.setAttribute = (name, value) => { button[name] = value; };
  const preference = new EventTarget();
  preference.matches = systemDark;
  const root = { lang: 'de-DE', dataset: {}, classList: { toggle() {} } };
  let render;
  const context = {
    document: {
      documentElement: root, body: { classList: root.classList },
      querySelector: id => id === '#sr-mode' ? button : null, dispatchEvent() {}
    },
    matchMedia: () => preference, CustomEvent,
    MutationObserver: class {
      constructor(fn) { render = fn; }
      observe() {}
    },
    localStorage: {
      getItem() { if (blocked) throw Error('blocked'); return saved; },
      setItem(key, value) { if (blocked) throw Error('blocked'); saved = value; }
    }
  };
  runInNewContext(bundle.outputFiles[0].text, context);
  context.theme.enableTheme();
  return { button, preference, root, render, saved: () => saved };
}

test('system changes apply until the user chooses a theme, even with storage blocked', async () => {
  const { root, button, preference } = await themeHarness({ blocked: true });
  assert.equal(root.dataset.srTheme, 'light');
  preference.matches = true;
  preference.dispatchEvent(new Event('change'));
  assert.equal(root.dataset.srTheme, 'dark');
  button.dispatchEvent(new Event('click'));
  preference.dispatchEvent(new Event('change'));
  assert.equal(root.dataset.srTheme, 'light');
});

test('saved choice wins over system settings and translated labels track the next action', async () => {
  const { root, button, render, saved } = await themeHarness({ saved: 'dark' });
  assert.equal(button['aria-label'], 'Heller Modus');
  button.dispatchEvent(new Event('click'));
  assert.equal(saved(), 'light');
  assert.equal(button.title, 'Dunkler Modus');
  const translations = new Set();
  for (const lang of ['en','pl','de','fr','pt','it','la','es']) {
    root.lang = lang;
    render();
    translations.add(button['aria-label']);
    assert.equal(button.title, button['aria-label']);
  }
  assert.equal(translations.size, 8);
  root.lang = 'unknown';
  render();
  assert.equal(button.title, 'Dark mode');
});

test('the published entry point declares its own canonical URL', () => {
  const head = readFileSync('dist/index.html', 'utf8').split('</head>')[0];
  assert.deepEqual(head.match(/<link rel="canonical"[^>]*>/g), [
    '<link rel="canonical" href="https://drlechk.github.io/smartrosary-audio/">'
  ]);
  assert.doesNotMatch(head, /noindex/i);
});
