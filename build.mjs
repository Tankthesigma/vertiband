// The public deployment should never include the repository, chat or app archives.
import { cp, mkdir, rm, readFile, writeFile } from 'node:fs/promises';

const out = new URL('./dist/', import.meta.url);
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
for (const file of [
  'index.html',
  'for-clinicians.html',
  'live-gyro.html',
  'tokens.css',
  'site.js',
  'epley.js',
  'canal.js',
  'studio.js',
  'motion.js',
  'assets/current',
]) {
  await cp(new URL(file, import.meta.url), new URL(file, out), {
    recursive: true,
    // Only the Tidal Blue film is linked on the public site.
    filter: (path) =>
      !/VertiBand-intro(?:-\w+)?\.mp4$/.test(path) || path.endsWith('VertiBand-intro-tide.mp4'),
  });
}

// Embedded type keeps the exported pages legible when opened via file:// as well as HTTPS.
const style = new URL('tokens.css', out);
let css = await readFile(style, 'utf8');
for (const [, path] of css.matchAll(/url\((assets\/current\/type\/[a-z-]+\.woff2)\)/g)) {
  const font = new URL(path, out);
  css = css.replace(path, 'data:font/woff2;base64,' + (await readFile(font, 'base64')));
  await rm(font);
}
await writeFile(style, css);

// Draw each sample from its own mono 16-bit PCM audio. This keeps the player
// lightweight and lets file:// previews work without a Web Audio fetch.
const home = new URL('index.html', out);
let html = await readFile(home, 'utf8');
for (const [tag, cue] of html.matchAll(/class="clip" data-cue="([a-z0-9-]+)"/g)) {
  const audio = await readFile(new URL('assets/current/voice/' + cue + '.wav', out));
  const start = audio.indexOf('data') + 8;
  if (start < 8 || audio.readUInt16LE(22) !== 1 || audio.readUInt16LE(34) !== 16) {
    throw new Error('Unexpected sample format for ' + cue);
  }
  const frames = audio.readUInt32LE(start - 4) / 2;
  const duration = frames / audio.readUInt32LE(24);
  const peaks = Array.from({ length: 84 }, (_, i) => {
    let peak = 0;
    for (let j = Math.floor((i * frames) / 84); j < Math.floor(((i + 1) * frames) / 84); j++) {
      peak = Math.max(peak, Math.abs(audio.readInt16LE(start + j * 2)));
    }
    return Math.sqrt(peak);
  });
  const max = Math.max(1, ...peaks);
  const levels = peaks.map((peak) => Math.round((peak * 100) / max)).join(',');
  html = html.replace(
    tag,
    tag + ' data-levels="' + levels + '" data-duration="' + duration.toFixed(3) + '"',
  );
}
await writeFile(home, html);
