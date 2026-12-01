'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const start = html.indexOf('  const HIFZ_RECITERS_KEY =');
const end = html.indexOf('  document.querySelectorAll(".hifz-rate-row button")', start);
assert.ok(start > 0 && end > start, 'Exercise the production reciter ingress and renderer');
const production = html.slice(start, end);
let browser;
test.before(async () => { browser = await chromium.launch(); });
test.after(async () => { await browser?.close(); });

async function reciters({ cache = null, response = null, filter = '' } = {}) {
  const context = await browser.newContext();
  const page = await context.newPage();
  try {
    // Every request stays in this synthetic fixture; no remote service is contacted.
    await page.route('**/*', route => route.fulfill({ contentType: 'text/html', body:
      '<div id="hifzReciterSheet"><div id="hifzReciterList"></div><input id="hifzReciterSearch"><button id="hifzReciterClose"></button></div><button id="hifzPlReciter"></button>' }));
    await page.goto('http://reciter.test/');
    return await page.evaluate(async ({ production, cache, response, filter }) => {
      localStorage.setItem('h2do-reciters', JSON.stringify(cache));
      window.fetch = response === null ? () => Promise.reject(new Error('offline fixture')) :
        async () => ({ ok: true, json: async () => response });
      window.reciterInjected = 0;
      const run = new Function('hifzCurrentReciter', production + '\nreturn {render:hifzRenderReciterList,name:hifzReciterName};');
      const api = run(() => 'ar.alafasy');
      await new Promise(resolve => setTimeout(resolve, 0));
      api.render(filter);
      await new Promise(resolve => setTimeout(resolve, 30));
      return {
        rows: Array.from(document.querySelectorAll('.hifz-reciter-opt'), row => ({
          name: row.querySelector('span')?.textContent,
          englishName: row.querySelector('small')?.textContent || '',
          active: row.classList.contains('active')
        })),
        markup: document.querySelectorAll('#hifzReciterList img, #hifzReciterList svg').length,
        injected: window.reciterInjected,
        resolvedName: api.name('ar.alafasy'),
        cached: JSON.parse(localStorage.getItem('h2do-reciters'))
      };
    }, { production, cache, response, filter });
  } finally { await context.close(); }
}

const payload = '<img src="/invalid-image" onerror="window.reciterInjected += 1">';
const hostile = { identifier: 'ar.alafasy', name: payload, englishName: payload };

test('cached reciter names render as literal text without executable markup', async () => {
  const result = await reciters({ cache: [hostile] });
  assert.equal(result.injected, 0);
  assert.equal(result.markup, 0);
  assert.deepEqual(result.rows, [{ name: payload, englishName: payload, active: true }]);
});

test('remote reciter names render as literal text and remain safe after caching', async () => {
  const result = await reciters({ response: { data: [hostile] } });
  assert.equal(result.injected, 0);
  assert.equal(result.markup, 0);
  assert.equal(result.rows[0].name, payload);
  const restored = await reciters({ cache: result.cached });
  assert.equal(restored.markup, 0);
  assert.equal(restored.injected, 0);
});

test('malformed reciter cache shapes preserve a usable offline fallback', async () => {
  for (const cache of [{ length: 1 }, 'not an array', 42, true, [null, false, {}]]) {
    const result = await reciters({ cache });
    assert.ok(result.rows.length >= 9, JSON.stringify(cache));
    assert.equal(result.rows[0].name, 'مشاري العفاسي');
    assert.equal(result.resolvedName, 'مشاري العفاسي');
  }
});

test('mixed remote records retain valid reciters, reject unsafe ids, and deduplicate', async () => {
  const valid = { identifier: 'ar.alafasy', name: 'مشاري العفاسي', englishName: 'Alafasy' };
  const result = await reciters({ response: { data: [
    null, false, {}, { identifier: '../other', name: 'unsafe path' },
    { identifier: 'ar.bad?x=y', name: 'unsafe query' }, valid, valid,
    { identifier: 'ar.husary', name: 123, englishName: {} }
  ] } });
  assert.equal(result.rows.filter(row => row.name === valid.name).length, 1);
  assert.equal(result.rows.some(row => row.name.startsWith('unsafe')), false);
  assert.ok(result.cached.every(row => typeof row.identifier === 'string' &&
    typeof row.name === 'string' && typeof row.englishName === 'string'));
  const searched = await reciters({ cache: result.cached, filter: 'ALAFASY' });
  assert.deepEqual(searched.rows, [{ name: valid.name, englishName: valid.englishName, active: true }]);
});

test('an invalid remote response preserves a previously valid cached list', async () => {
  const valid = { identifier: 'ar.husary', name: 'محمود الحصري', englishName: 'Al-Husary' };
  const result = await reciters({ cache: [valid], response: { data: [{ identifier: '../bad' }] } });
  assert.deepEqual(result.rows, [{ name: valid.name, englishName: valid.englishName, active: false }]);
});
