// Data and engine checks: run with `node --test tests/`
const test = require('node:test');
const assert = require('node:assert/strict');
const engine = require('../js/engine.js');
const SPECIES = { dog: require('../js/data/dogs.js'), cat: require('../js/data/cats.js') };

function randomAnswers(species, rand = Math.random) {
  const a = {};
  for (const q of species.questions) a[q.id] = q.options[Math.floor(rand() * q.options.length)].value;
  return a;
}

for (const [id, species] of Object.entries(SPECIES)) {
  test(`${id}: every breed is complete and well-formed`, () => {
    const names = new Set();
    const validReasonKeys = new Set(species.questions.flatMap(q => q.options.map(o => `${q.id}_${o.value}`)));
    const photoKey = species.photoSource === 'dogceo' ? 'dogCeo' : 'catApiId';
    for (const b of species.breeds) {
      assert.ok(!names.has(b.name), `duplicate ${b.name}`);
      names.add(b.name);
      for (const k of ['name', 'wikiTitle', 'note']) assert.ok(typeof b[k] === 'string' && b[k].length, `${b.name} missing ${k}`);
      assert.ok(photoKey in b, `${b.name} missing ${photoKey}`);
      assert.ok(Array.isArray(b.tags) && b.tags.length >= 2, `${b.name} tags`);
      assert.deepEqual(Object.keys(b.traits).sort(), species.questions.map(q => q.id).sort(), `${b.name} trait keys`);
      for (const q of species.questions) {
        assert.deepEqual(Object.keys(b.traits[q.id]).sort(), q.options.map(o => o.value).sort(), `${b.name}.${q.id} options`);
        for (const v of Object.values(b.traits[q.id])) assert.ok(Number.isInteger(v) && v >= 0 && v <= 3, `${b.name}.${q.id} weight ${v}`);
      }
      for (const k of Object.keys(b.reasons)) assert.ok(validReasonKeys.has(k), `${b.name} bad reason key ${k}`);
      if (engine.isAllergyFriendly(species, b)) assert.ok(b.reasons.coat_allergy, `${b.name} needs a coat_allergy reason`);
    }
  });

  test(`${id}: allergy answer only ever returns allergy-friendly breeds`, () => {
    const pool = species.breeds.filter(b => engine.isAllergyFriendly(species, b));
    assert.ok(pool.length >= 10, `only ${pool.length} allergy-friendly breeds`);
    for (let i = 0; i < 3000; i++) {
      const a = randomAnswers(species);
      a[species.allergy.question] = species.allergy.answer;
      const r = engine.scoreBreeds(species, a);
      assert.equal(r.length, pool.length);
      assert.ok(r.every(x => engine.isAllergyFriendly(species, x.breed)));
    }
  });

  test(`${id}: every breed can reach the top 5`, () => {
    const best = Object.fromEntries(species.breeds.map(b => [b.name, Infinity]));
    let seed = 42;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 40000; i++) {
      engine.scoreBreeds(species, randomAnswers(species, rand)).forEach((r, rank) => { best[r.breed.name] = Math.min(best[r.breed.name], rank + 1); });
    }
    const never = Object.entries(best).filter(([, r]) => r > 5).map(([n]) => n);
    assert.deepEqual(never, []);
  });

  test(`${id}: answer codes round-trip and reject bad input`, () => {
    const a = randomAnswers(species);
    const code = engine.encodeAnswers(species, a);
    assert.equal(code.length, species.questions.length);
    assert.deepEqual(engine.decodeAnswers(species, code), a);
    for (const bad of ['', '12', '9'.repeat(species.questions.length), 'abc', null, code + '0', '<script>']) {
      assert.equal(engine.decodeAnswers(species, bad), null, `accepted ${bad}`);
    }
  });
}

test('share URL and text', () => {
  const url = engine.shareUrl('https://example.com/app/?pet=dog&a=1#x', 'cat', '012');
  assert.equal(url, 'https://example.com/app/?pet=cat&a=012');
  const results = engine.scoreBreeds(SPECIES.cat, randomAnswers(SPECIES.cat));
  const text = engine.shareText(SPECIES.cat, results);
  assert.match(text, /^My top cat breed matches/);
  assert.equal(text.split('\n').filter(l => /^\d\. /.test(l)).length, 5);
});

test('vendored Capacitor runtime matches the installed @capacitor/core', { skip: !require('node:fs').existsSync(require('node:path').join(__dirname, '..', 'node_modules', '@capacitor', 'core')) }, () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const vendored = fs.readFileSync(path.join(__dirname, '..', 'js', 'vendor', 'capacitor.js'), 'utf8');
  const installed = fs.readFileSync(require.resolve('@capacitor/core/dist/capacitor.js'), 'utf8');
  assert.equal(vendored, installed, 'run: cp node_modules/@capacitor/core/dist/capacitor.js js/vendor/');
});

test('every option icon is drawn in the icon set', () => {
  const art = require('../js/art.js');
  for (const species of Object.values(SPECIES)) {
    for (const q of species.questions) {
      for (const o of q.options) assert.ok(art.iconNames.includes(o.icon), `${species.id}.${q.id}.${o.value}: no icon named "${o.icon}"`);
    }
  }
  for (const name of art.iconNames) assert.match(art.icon(name), /^<svg [^>]*viewBox="0 0 32 32"/);
});
