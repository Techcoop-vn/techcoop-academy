import { build } from 'esbuild';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

await mkdir('dist', { recursive: true });
const common = {
  entryPoints: ['src/player.js'], bundle: true, target: ['es2022'],
  loader: { '.css': 'text', '.woff2': 'dataurl' }, minify: true,
  legalComments: 'linked',
};
await build({ ...common, format: 'esm', outfile: 'dist/lesson-player.js' });
await build({ ...common, format: 'iife', globalName: 'LessonPlayer', outfile: 'dist/lesson-player.browser.js' });
if (process.argv.includes('--academy')) {
  await build({ ...common, entryPoints: ['../../src/academy-player-entry.js'], format: 'iife',
    globalName: 'AcademyLessonPlayer', outfile: 'dist/academy-lesson-player.js' });
}
// The same stylesheet is embedded by mount; this copy is for shadow-root embedding tooling.
await writeFile('dist/lesson-player.css', await readFile('src/style.css'));
const html = await readFile('examples/index.html', 'utf8');
const js = await readFile('dist/lesson-player.browser.js', 'utf8');
const sample = await readFile('examples/sample.json', 'utf8');
const notices = (await Promise.all(['lucide', '@fontsource-variable/jetbrains-mono'].map(async name =>
  `${name}\n${await readFile(`node_modules/${name}/LICENSE`, 'utf8')}`))).join('\n\n');
await writeFile('dist/THIRD-PARTY-NOTICES.txt', notices);
await writeFile('dist/standalone.html', html
  .replace('<script src="../dist/lesson-player.browser.js"></script>', () => `<script>${js.replace(/<\/script/gi, '<\\/script')}</script>`)
  .replace("fetch('./sample.json').then(r => r.json())", () => `Promise.resolve(${sample.replace(/</g, '\\u003c')})`)
  .replace('</html>', () => `<script type="text/plain" id="third-party-notices">${notices.replace(/</g, '&lt;')}</script>\n</html>`));
console.log('Built ESM, browser IIFE, scoped CSS and offline standalone.html');
