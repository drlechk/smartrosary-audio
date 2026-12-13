import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';

// Keep the standalone page usable from file:// and from branch-based hosting.
const result = await build({
  entryPoints: ['src/main.ts'], bundle: true, write: false, format: 'iife',
  target: 'es2022', legalComments: 'inline',
  banner: { js: '// Generated from src/main.ts. Run npm run compile after editing.' }
});
const output = 'design/site.js';
const source = result.outputFiles[0].text;
if (process.argv.includes('--check')) {
  if (await readFile(output,'utf8') !== source) throw new Error('Run npm run compile to refresh ' + output);
} else {
  await writeFile(output,source);
}
