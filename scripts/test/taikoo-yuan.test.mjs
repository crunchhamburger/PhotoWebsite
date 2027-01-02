import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';

// Export all three public files together with the apartment project's build-web.cjs.
// The browser keeps the two content-addressed files across return visits.
const dir = new URL('../../public/', import.meta.url);
const page = readFileSync(new URL('taikoo-yuan.html', dir), 'utf8');
const folder = new URL('ty-residence/', dir);
test('walkthrough page and its two assets are a matching release', () => {
  const js = page.match(/src="\/ty-residence\/(tour\.[a-f0-9]{16}\.js)"/)?.[1];
  const scene = page.match(/href="\/ty-residence\/(scene\.[a-f0-9]{16}\.data)"/)?.[1];
  assert.ok(js && scene);
  assert.deepEqual(readdirSync(folder).sort(), [scene, js]);
  for (const name of [scene, js]) {
    const bytes = readFileSync(new URL(name, folder));
    const digest = createHash('sha256').update(bytes).digest('hex');
    assert.equal(digest.slice(0, 16), name.split('.')[1]);
  }
  assert.ok(readFileSync(new URL(js, folder), 'utf8').includes('/ty-residence/' + scene));
});
test('walkthrough is unlisted and contains no source-model embed', () => {
  assert.match(page, /name="robots" content="noindex,/);
  assert.doesNotMatch(page, /id="model"|\.glb\b|\.pdf\b|file:\/\//i);
  const config = JSON.parse(readFileSync(new URL('../../vercel.json', import.meta.url)));
  for (const path of ['/taikoo-yuan', '/ty-residence/(.*)']) {
    const route = config.headers.find(({source}) => source === path);
    assert.ok(route?.headers.some(h => h.key === 'X-Robots-Tag' && h.value.includes('noindex')));
  }
});
