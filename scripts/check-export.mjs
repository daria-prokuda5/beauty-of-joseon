import assert from 'node:assert/strict';
import { readdir, readFile, stat } from 'node:fs/promises';
import { join, relative } from 'node:path';

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';
const origin = process.env.TEST_ORIGIN || 'http://127.0.0.1:4173';
async function walk(dir) {
  const files = [];
  for (const entry of await readdir(dir, {withFileTypes:true})) {
    const path = join(dir, entry.name);
    files.push(...(entry.isDirectory() ? await walk(path) : [path]));
  }
  return files;
}
const files = await walk('out');
assert((await stat('out/index.html')).size > 0);
assert((await stat('out/404.html')).size > 0);
let checkedUrls = 0;
async function checkUrl(url) {
  const response = await fetch(url);
  assert.equal(response.status, 200, url);
  assert((await response.arrayBuffer()).byteLength > 0, url);
  checkedUrls++;
}
for (const path of await walk('public')) {
  const file = relative('public', path).replaceAll('\\', '/');
  assert.deepEqual(await readFile(path), await readFile(join('out', file)), `Copied public file: ${file}`);
  await checkUrl(`${origin}${basePath}/${file.split('/').map(encodeURIComponent).join('/')}`);
}
for (const path of files.filter(path => /\.(html|css)$/.test(path))) {
  const source = await readFile(path, 'utf8');
  const fileUrl = `${origin}${basePath}/${relative('out', path).replaceAll('\\', '/')}`;
  const urls = path.endsWith('.css')
    ? [...source.matchAll(/url\(\s*["']?([^\s"')]+)["']?\s*\)/g)].map(match=>match[1])
    : [...source.matchAll(/<(?:link|script|img|video|source|a)\b[^>]*>/g)]
      .filter(match=>!match[0].includes('rel="preconnect"'))
      .flatMap(match=>[...match[0].matchAll(/(?:src|href|poster)="([^"]+)"/g)].map(attribute=>attribute[1]));
  for (const url of new Set(urls)) {
    if (url.startsWith('#') || /^(?:data:|https?:|mailto:|tel:)/.test(url)) continue;
    assert(!basePath || !url.startsWith('/') || url.startsWith(`${basePath}/`), `Unprefixed URL: ${url}`);
    await checkUrl(new URL(url.replaceAll('&amp;', '&'), fileUrl));
  }
}
console.log(`Static export OK: ${files.length} files, ${checkedUrls} resource checks, basePath=${basePath || '(root)'}`);
