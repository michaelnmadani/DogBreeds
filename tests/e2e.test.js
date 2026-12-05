// Browser tests: run with `npm run test:e2e` (needs Playwright's Chromium).
// The site is served from a local static server under /DogBreeds/, like
// GitHub Pages, and every external photo request is answered with a mock.
// Every page records the requests it makes, and the server records what it
// receives, so tests can check exactly what leaves the browser.
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

// E2E_ROOT=www tests the built output (what Vercel and the native apps ship)
const ROOT = path.resolve(__dirname, '..', process.env.E2E_ROOT || '.');
const BASE_PATH = '/DogBreeds/';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const DOG = require('../js/data/dogs.js');
const CAT = require('../js/data/cats.js');

// The only hosts the app may contact besides its own: the photo services
const PHOTO_HOSTS = ['dog.ceo', 'images.dog.ceo', 'api.thecatapi.com', 'cdn2.thecatapi.com', 'en.wikipedia.org', 'upload.wikimedia.org'];
const serverLog = [];
let server, browser, origin;

test.before(async () => {
  server = http.createServer((req, res) => {
    serverLog.push(`${req.method} ${req.url}`);
    const url = new URL(req.url, 'http://x');
    if (!url.pathname.startsWith(BASE_PATH)) { res.writeHead(404); return res.end(); }
    let file = path.join(ROOT, decodeURIComponent(url.pathname.slice(BASE_PATH.length)));
    if (file.endsWith(path.sep) || fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    if (!file.startsWith(ROOT) || !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  origin = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
});

test.after(async () => {
  await browser.close();
  server.close();
});

async function newPage(options = {}) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, permissions: ['clipboard-read', 'clipboard-write'], ...options });
  const page = await context.newPage();
  page.errors = [];
  page.on('pageerror', e => page.errors.push(e.message));
  // Console errors include Content-Security-Policy violations
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) page.errors.push(m.text()); });
  page.requests = [];
  page.on('request', r => page.requests.push({ url: r.url(), method: r.method(), body: r.postData() }));
  page.on('websocket', ws => page.errors.push(`opened a WebSocket to ${ws.url()}`));
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, route => {
    const url = route.request().url();
    const json = body => route.fulfill({ json: body, headers: { 'access-control-allow-origin': '*' } });
    if (url.includes('dog.ceo/api/breed/')) return json({ status: 'success', message: 'https://images.dog.ceo/breeds/test/dog.png' });
    if (url.includes('thecatapi.com/v1/images/search')) {
      const id = new URL(url).searchParams.get('breed_ids');
      return json([{ url: 'https://cdn2.thecatapi.com/images/test.png', breeds: [{ id }] }]);
    }
    if (url.includes('/api/rest_v1/page/summary/')) return json({ thumbnail: { source: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/Test_photo.jpg/320px-Test_photo.jpg' }, content_urls: { desktop: { page: 'https://en.wikipedia.org/wiki/Test' } } });
    if (url.includes('/w/api.php')) return json({ query: { pages: { 1: { imageinfo: [{ extmetadata: { Artist: { value: '<a href="x">Jane <b>Doe</b></a><script>bad()</script>' }, LicenseShortName: { value: 'CC BY-SA 4.0' } } }] } } } });
    if (/^https:\/\/(images\.dog\.ceo|cdn2\.thecatapi\.com|upload\.wikimedia\.org)\//.test(url)) return route.fulfill({ body: PNG, contentType: 'image/png' });
    return route.abort();
  });
  return page;
}

async function answerAll(page, species, values, start = 0) {
  for (let i = start; i < species.questions.length; i++) {
    const q = species.questions[i];
    await page.waitForFunction(text => document.getElementById('questionText').textContent === text, q.text);
    await page.click(`#options .option[data-value="${values[q.id] || q.options[0].value}"]`);
  }
  await page.waitForSelector('#screenResults:not([hidden])');
}

test('dog quiz end to end, with back navigation and results in the URL', async () => {
  const page = await newPage();
  await page.goto(origin + BASE_PATH);
  await page.waitForSelector('#screenHome:not([hidden])');
  assert.match(await page.textContent('#dogCount'), new RegExp(`${DOG.breeds.length} breeds`));
  assert.equal(await page.locator('.hero-art svg, .brand-mark svg, .pet-card-art svg').count(), 4, 'logo, hero and pet artwork are drawn');
  await page.click('[data-pet-choice="dog"]');
  assert.equal(await page.getAttribute('body', 'data-pet'), 'dog');
  await page.waitForSelector('#options .option');
  assert.equal(await page.locator('#options .option-icon svg > *').count() > 0, true, 'options have drawn icons');
  assert.equal(await page.locator('#progressBar .progress-seg').count(), DOG.questions.length);

  // Answer three questions, then use the browser back button
  for (let i = 0; i < 3; i++) {
    await page.waitForFunction(t => document.getElementById('questionText').textContent === t, DOG.questions[i].text);
    await page.click('#options .option:nth-child(2)');
  }
  await page.waitForFunction(t => document.getElementById('questionText').textContent === t, DOG.questions[3].text);
  await page.goBack();
  await page.waitForFunction(t => document.getElementById('questionText').textContent === t, DOG.questions[2].text);
  assert.equal(await page.getAttribute('#options .option:nth-child(2)', 'aria-pressed'), 'true', 'previous answer is kept');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'questionText', 'focus moves to the question');

  await answerAll(page, DOG, {}, 2);
  assert.match(page.url(), /\/DogBreeds\/#pet=dog&a=\d{12}$/);
  await page.waitForFunction(() => document.getElementById('toast').textContent === 'Saved on this device');
  assert.equal(await page.locator('#results > li').count(), 5);
  assert.match(await page.textContent('#resultsTitle'), /Your top 5 dog breeds/);
  await page.waitForSelector('#results .breed-photo img.loaded');
  await page.waitForFunction(() => /Jane Doe · CC BY-SA 4.0/.test(document.querySelector('#results .photo-credit')?.textContent || '') || document.querySelector('#results .photo-credit')?.textContent === 'Photo: Dog CEO');

  // Show more
  await page.click('#moreBtn');
  assert.equal(await page.locator('#moreResults > li').count(), 5);
  assert.equal(await page.getAttribute('#moreBtn', 'aria-expanded'), 'true');

  // Reload keeps the results
  await page.reload();
  await page.waitForSelector('#screenResults:not([hidden])');
  assert.equal(await page.locator('#sharedBanner').isHidden(), true);
  assert.deepEqual(page.errors, []);
});

test('allergy answer shows only allergy-friendly cats and the advisory', async () => {
  const page = await newPage();
  await page.goto(origin + BASE_PATH + '#pet=cat');
  await page.waitForSelector('#screenQuiz:not([hidden])');
  await answerAll(page, CAT, { coat: 'allergy' });
  assert.equal(await page.locator('#allergyCallout').isVisible(), true);
  const badges = await page.locator('#results .tag-allergy').count();
  assert.equal(badges, 5, 'every result carries the allergy badge');
  assert.deepEqual(page.errors, []);
});

test('a shared link opens straight to the results with a banner', async () => {
  const page = await newPage();
  const code = '0'.repeat(DOG.questions.length);
  await page.goto(`${origin}${BASE_PATH}#pet=dog&a=${code}`);
  await page.waitForSelector('#screenResults:not([hidden])');
  assert.equal(await page.locator('#sharedBanner').isVisible(), true);
  assert.match(await page.textContent('#resultsTitle'), /Their top 5 dog breeds/);
  assert.equal(await page.evaluate(() => localStorage.length), 0, 'someone else\'s results are not saved');
  await page.click('#sharedTakeQuiz');
  await page.waitForSelector('#screenQuiz:not([hidden])');

  // A tampered code falls back to the quiz
  await page.goto(`${origin}${BASE_PATH}#pet=dog&a=99<script>`);
  await page.waitForSelector('#screenQuiz:not([hidden]), #screenHome:not([hidden])');

  // Links shared before the answers moved after the # still open, and the
  // address is tidied so a reload doesn't send the answers to the server again
  await page.goto(`${origin}${BASE_PATH}?pet=dog&a=${code}`);
  await page.waitForSelector('#screenResults:not([hidden])');
  assert.equal(await page.locator('#sharedBanner').isVisible(), true);
  assert.equal(page.url(), `${origin}${BASE_PATH}#pet=dog&a=${code}`);
  assert.deepEqual(page.errors, []);
});

test('share sheet: links, copy and image', async () => {
  const page = await newPage();
  await page.goto(`${origin}${BASE_PATH}#pet=cat&a=${'1'.repeat(CAT.questions.length)}`);
  await page.waitForSelector('#screenResults:not([hidden])');
  await page.click('#shareBtn');
  await page.waitForSelector('#shareSheet[open]');
  await page.waitForFunction(() => document.getElementById('shareCard').src.startsWith('data:image/png'));
  const preview = await page.textContent('#sharePreview');
  assert.match(preview, /My top cat breed matches/);
  assert.match(preview, /\/DogBreeds\/#pet=cat&a=1{12}/);

  const hrefs = await page.$$eval('#shareGrid a', as => as.map(a => a.href));
  assert.deepEqual(await page.$$eval('#shareGrid a', as => [...new Set(as.map(a => a.rel))]), ['noopener noreferrer']);
  for (const prefix of ['https://wa.me/?text=', 'sms:', 'mailto:', 'https://www.facebook.com/sharer/', 'https://twitter.com/intent/tweet', 'https://t.me/share/url']) {
    assert.ok(hrefs.some(h => h.startsWith(prefix)), `missing ${prefix}`);
  }
  const wa = decodeURIComponent(hrefs.find(h => h.startsWith('https://wa.me')).split('text=')[1]);
  assert.match(wa, /1\. .+ \(\d+% match\)/);

  await page.click('#shareGrid button:has-text("Copy link")');
  await page.waitForSelector('#toast.show');
  assert.match(await page.evaluate(() => navigator.clipboard.readText()), /#pet=cat&a=/);

  const [download] = await Promise.all([page.waitForEvent('download'), page.click('#shareGrid button:has-text("image")')]);
  assert.match(download.suggestedFilename(), /^breed-finder-cats\.png$/);
  const file = await download.path();
  assert.ok(fs.statSync(file).size > 20000, 'image card was drawn');

  await page.keyboard.press('Escape');
  await page.waitForSelector('#shareSheet:not([open])', { state: 'attached' });
  // The close button submits the sheet's method="dialog" form, which the CSP must allow
  await page.click('#shareBtn');
  await page.click('#shareSheet button[value="close"]');
  await page.waitForSelector('#shareSheet:not([open])', { state: 'attached' });
  assert.deepEqual(page.errors, []);
});

test('old /cats/ URL redirects to the cat quiz', async () => {
  const page = await newPage();
  await page.goto(origin + BASE_PATH + 'cats/');
  await page.waitForSelector('#screenQuiz:not([hidden])');
  assert.equal(await page.getAttribute('body', 'data-pet'), 'cat');
});

test('accessibility: no axe violations on each screen, light and dark', async () => {
  const axeSource = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
  for (const colorScheme of ['light', 'dark']) {
    // Injecting axe is an inline script, which the page's CSP rightly blocks
    const page = await newPage({ colorScheme, bypassCSP: true });
    const check = async label => {
      await page.waitForTimeout(400); // let entrance animations settle
      await page.addScriptTag({ content: axeSource });
      const violations = await page.evaluate(async () => (await window.axe.run(document)).violations.map(v => `${v.id} (${v.nodes.length}): ${v.nodes[0].target}`));
      assert.deepEqual(violations, [], `${colorScheme} ${label}`);
    };
    await page.goto(origin + BASE_PATH);
    await page.evaluate(([dog, cat]) => localStorage.setItem('breedFinder.saved.v1', JSON.stringify([{ pet: 'dog', code: dog, at: Date.now() }, { pet: 'cat', code: cat, at: Date.now() - 864e5 }])), ['1'.repeat(DOG.questions.length), '0'.repeat(CAT.questions.length)]);
    await page.reload();
    await page.waitForSelector('#saved:not([hidden])');
    await check('home');
    await page.click('[data-pet-choice="dog"]');
    await page.waitForSelector('#screenQuiz:not([hidden])');
    await check('quiz');
    await page.goto(`${origin}${BASE_PATH}#pet=dog&a=${'1'.repeat(DOG.questions.length)}`);
    await page.waitForSelector('#results .breed-photo img.loaded');
    await check('results');
    await page.click('#shareBtn');
    await page.waitForSelector('#shareSheet[open]');
    await check('share sheet');
  }
});

test('Wikipedia fallback photo shows a sanitised author and licence credit', async () => {
  const page = await newPage();
  // Make dog.ceo fail so every card falls back to Wikipedia
  await page.route(/dog\.ceo\/api/, route => route.fulfill({ status: 404, body: '' }));
  await page.goto(`${origin}${BASE_PATH}#pet=dog&a=${'0'.repeat(DOG.questions.length)}`);
  await page.waitForFunction(() => document.querySelector('#results .photo-credit')?.textContent.includes('Jane Doe'));
  const credit = page.locator('#results .photo-credit').first();
  assert.equal(await credit.textContent(), 'Photo: Jane Doe · CC BY-SA 4.0 · Wikimedia Commons');
  assert.equal(await credit.getAttribute('href'), 'https://commons.wikimedia.org/wiki/File:Test_photo.jpg');
  assert.equal(await page.locator('#results .photo-credit b, #results .photo-credit script').count(), 0, 'no HTML from metadata is rendered');
  assert.equal(await credit.getAttribute('rel'), 'noopener noreferrer');
  assert.deepEqual(page.errors, []);
});

test('inside the native app, sharing goes through the Capacitor Share and Filesystem plugins', async () => {
  const page = await newPage();
  // Emulates what the Android shell injects before the page loads: the bridge
  // object, the list of installed plugins, and the call channel. The app's own
  // copy of Capacitor's runtime then builds the plugin proxies, as on a device.
  await page.addInitScript(() => {
    window.__calls = [];
    window.androidBridge = {};
    window.Capacitor = {
      PluginHeaders: [
        { name: 'Share', methods: [{ name: 'share', rtype: 'promise' }] },
        { name: 'Filesystem', methods: [{ name: 'writeFile', rtype: 'promise' }] },
      ],
      nativePromise: async (pluginName, method, opts) => {
        if (method === 'writeFile') {
          window.__calls.push([pluginName, method, { path: opts.path, directory: opts.directory, bytes: opts.data.length }]);
          return { uri: 'file:///cache/' + opts.path };
        }
        window.__calls.push([pluginName, method, opts]);
        return {};
      },
    };
  });
  await page.goto(`${origin}${BASE_PATH}#pet=dog&a=${'1'.repeat(DOG.questions.length)}`);
  await page.waitForSelector('#screenResults:not([hidden])');
  await page.click('#shareBtn');
  await page.waitForSelector('#shareSheet[open]');
  assert.equal(await page.locator('#shareGrid a').count(), 0, 'web quick links are hidden in the app');
  assert.equal(await page.locator('#nativeShareBtn').isVisible(), true);

  await page.click('#nativeShareBtn');
  await page.waitForFunction(() => window.__calls.length === 1);
  const [plugin, method, opts] = (await page.evaluate(() => window.__calls))[0];
  assert.equal(plugin, 'Share');
  assert.equal(method, 'share');
  assert.equal(opts.url, `https://michaelnmadani.github.io/DogBreeds/#pet=dog&a=${'1'.repeat(DOG.questions.length)}`, 'app shares the public site URL');
  assert.match(opts.text, /My top dog breed matches/);

  await page.click('#shareBtn');
  await page.click('#shareGrid button:has-text("Share image")');
  await page.waitForFunction(() => window.__calls.length === 3);
  const calls = await page.evaluate(() => window.__calls.slice(1));
  assert.deepEqual(calls[0].slice(0, 2), ['Filesystem', 'writeFile']);
  assert.equal(calls[0][2].directory, 'CACHE');
  assert.ok(calls[0][2].bytes > 20000, 'base64 PNG was written');
  assert.deepEqual(calls[1][2].files, ['file:///cache/breed-finder-dogs.png']);
  assert.deepEqual(page.errors, []);
});

test('previous results are saved on this device and can be reopened, removed and cleared', async () => {
  const page = await newPage();
  await page.goto(origin + BASE_PATH);
  await page.waitForSelector('#screenHome:not([hidden])');
  assert.equal(await page.locator('#saved').isHidden(), true, 'nothing saved yet');

  // Finish a dog quiz and a cat quiz
  await page.click('[data-pet-choice="dog"]');
  await answerAll(page, DOG, {});
  const dogTop = await page.textContent('#results .breed-name');
  const dogUrl = page.url();
  await page.click('#otherPetBtn');
  await answerAll(page, CAT, { coat: 'allergy' });
  const catTop = await page.textContent('#results .breed-name');

  // Both are listed on the home screen, newest first, and survive a reload
  await page.click('#homeBtn');
  await page.reload();
  await page.waitForSelector('#saved:not([hidden])');
  assert.deepEqual(await page.$$eval('#savedList .saved-name', ns => ns.map(n => n.textContent)), [catTop, dogTop]);
  assert.match(await page.textContent('#savedList .saved-meta'), /^Cat quiz · /);
  assert.match(await page.textContent('.saved-note'), /only on this device/);

  // Reopening shows them as your own results; Back returns home
  await page.click('#savedList .saved-item:nth-child(2) .saved-open');
  await page.waitForSelector('#screenResults:not([hidden])');
  assert.equal(page.url(), dogUrl);
  assert.equal(await page.locator('#sharedBanner').isHidden(), true);
  assert.match(await page.textContent('#resultsTitle'), /Your top 5 dog breeds/);
  assert.match(await page.textContent('#resultsLead'), /saved on this device/);
  await page.click('#topBack');
  await page.waitForSelector('#screenHome:not([hidden])');

  // Taking the same quiz with the same answers doesn't add a duplicate
  await page.click('[data-pet-choice="dog"]');
  await answerAll(page, DOG, {});
  await page.click('#homeBtn');
  assert.deepEqual(await page.$$eval('#savedList .saved-name', ns => ns.map(n => n.textContent)), [dogTop, catTop]);

  // Remove one, then clear the rest (after confirming)
  await page.click('#savedList .saved-item:nth-child(2) .saved-remove');
  assert.equal(await page.locator('#savedList .saved-item').count(), 1);
  page.once('dialog', d => d.dismiss());
  await page.click('#savedClear');
  assert.equal(await page.locator('#savedList .saved-item').count(), 1, 'cancelling keeps them');
  page.once('dialog', d => d.accept());
  await page.click('#savedClear');
  await page.waitForSelector('#saved[hidden]', { state: 'attached' });
  assert.equal(await page.evaluate(() => localStorage.length), 0, 'nothing is left in storage');
  assert.deepEqual(page.errors, []);
});

test('saved results that were edited or damaged are ignored', async () => {
  const page = await newPage();
  await page.goto(origin + BASE_PATH);
  await page.evaluate(() => localStorage.setItem('breedFinder.saved.v1', JSON.stringify([
    { pet: '__proto__', code: '000000000000', at: 1 },
    { pet: 'dog', code: '<img src=x onerror=alert(1)>', at: 1 },
    { pet: 'dog', code: '000000000000', at: 'yesterday' },
    'junk', null, 42,
    { pet: 'cat', code: '0'.repeat(12), at: 1700000000000, extra: '<script>' },
  ])));
  await page.reload();
  await page.waitForSelector('#saved:not([hidden])');
  assert.equal(await page.locator('#savedList .saved-item').count(), 1, 'only the valid entry is shown');
  await page.evaluate(() => localStorage.setItem('breedFinder.saved.v1', '{not json'));
  await page.reload();
  await page.waitForSelector('#screenHome:not([hidden])');
  assert.equal(await page.locator('#saved').isHidden(), true);
  assert.deepEqual(page.errors, []);
});

test('the app still works when storage is blocked', async () => {
  const page = await newPage();
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('Blocked', 'SecurityError'); } });
  });
  await page.goto(origin + BASE_PATH + '#pet=dog');
  await answerAll(page, DOG, {});
  await page.click('#homeBtn');
  assert.equal(await page.locator('#saved').isHidden(), true);
  assert.deepEqual(page.errors, []);
});

test('addresses that are not a quiz go to the home screen instead of breaking the page', async () => {
  const page = await newPage();
  for (const hash of ['#pet=__proto__', '#pet=constructor', '#pet=toString&a=000000000000', '#pet=hasOwnProperty', '#pet=dog&a=__proto__', '#pet=fish', '#%E0%A4%A']) {
    await page.goto(`${origin}${BASE_PATH}${hash}`);
    await page.waitForSelector('#screenHome:not([hidden]), #screenQuiz:not([hidden])');
  }
  for (const query of ['?pet=__proto__', '?pet=constructor&a=000000000000']) {
    await page.goto(`${origin}${BASE_PATH}${query}`);
    await page.waitForSelector('#screenHome:not([hidden])');
  }
  assert.deepEqual(page.errors, []);
});

test('photos are only taken from the photo services\' own https hosts', async () => {
  const page = await newPage();
  // A misbehaving API: dog.ceo points at another site, Wikipedia at a script
  await page.route(/dog\.ceo\/api/, route => route.fulfill({ json: { status: 'success', message: 'https://tracker.example/pixel.png' }, headers: { 'access-control-allow-origin': '*' } }));
  await page.route(/\/api\/rest_v1\/page\/summary\//, route => route.fulfill({ json: { thumbnail: { source: 'javascript:alert(1)' }, content_urls: { desktop: { page: 'javascript:alert(2)' } } }, headers: { 'access-control-allow-origin': '*' } }));
  await page.goto(`${origin}${BASE_PATH}#pet=dog&a=${'0'.repeat(DOG.questions.length)}`);
  await page.waitForSelector('#screenResults:not([hidden])');
  await page.waitForFunction(() => document.querySelectorAll('#results .breed-photo.loading').length === 0);
  assert.equal(await page.locator('#results .breed-photo img').count(), 0, 'cards keep their drawn placeholder');
  assert.equal(await page.locator('#results .photo-credit').count(), 0);
  assert.ok(!page.requests.some(r => r.url.includes('tracker.example')), 'the other site was never contacted');
  assert.deepEqual(page.errors, []);
});

test('nothing is sent or logged anywhere: the only requests are GETs for the site and breed photos', async () => {
  const page = await newPage();
  serverLog.length = 0;
  // Record any Content-Security-Policy violation, as well as the console errors
  await page.addInitScript(() => {
    window.__violations = [];
    document.addEventListener('securitypolicyviolation', e => window.__violations.push(`${e.violatedDirective} ${e.blockedURI}`));
  });

  await page.goto(origin + BASE_PATH);
  await page.click('[data-pet-choice="dog"]');
  await answerAll(page, DOG, {});
  await page.waitForSelector('#results .breed-photo img.loaded');
  const dogCode = page.url().split('a=')[1];
  await page.click('#shareBtn');
  await page.waitForFunction(() => document.getElementById('shareCard').src.startsWith('data:image/png'));
  await page.keyboard.press('Escape');
  await page.click('#otherPetBtn');
  await answerAll(page, CAT, { coat: 'allergy' });
  await page.waitForSelector('#results .breed-photo img.loaded');
  const catCode = page.url().split('a=')[1];
  await page.reload();
  await page.click('#homeBtn');
  await page.click('#savedList .saved-open');
  await page.waitForSelector('#screenResults:not([hidden])');
  await page.waitForTimeout(500);

  assert.ok(page.requests.length > 0);
  for (const { url, method, body } of page.requests) {
    const { protocol, host } = new URL(url);
    if (protocol === 'data:' || protocol === 'blob:') continue;
    assert.equal(method, 'GET', `${method} ${url}`);
    assert.equal(body, null, `request with a body: ${url}`);
    assert.ok(url.startsWith(origin + BASE_PATH) || (protocol === 'https:' && PHOTO_HOSTS.includes(host)), `unexpected request to ${url}`);
    if (!url.startsWith(origin)) {
      for (const code of [dogCode, catCode]) assert.ok(!url.includes(code), `answers sent to ${host}`);
      assert.ok(!/[?&](a|pet|answers|history|saved)=/.test(url), `quiz data in ${url}`);
    }
  }
  // What the web host saw (and could log): only plain file requests, never the answers
  assert.ok(serverLog.length > 0);
  for (const line of serverLog) {
    assert.match(line, /^GET \/DogBreeds\/[\w./-]*$/, `server received: ${line}`);
  }
  assert.deepEqual(await page.evaluate(() => window.__violations), []);
  assert.ok(await page.locator('meta[http-equiv="Content-Security-Policy"]').count(), 'the page has a CSP');
  assert.deepEqual(page.errors, []);
});
