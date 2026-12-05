/* ============================================================
   BREED FINDER — photos.js
   Finds a photo for a breed. Each source is tried in order:
     dogs: dog.ceo → Wikipedia      cats: TheCatAPI → Wikipedia
   A source that can't vouch for the breed is skipped, so a card
   shows a placeholder rather than the wrong animal.
   ============================================================ */

(function (root) {
  // Optional free key from https://thecatapi.com. Without one, TheCatAPI may
  // ignore breed filtering, so its photos are only used when tagged with the breed.
  const CAT_API_KEY = '';
  const cache = new Map();

  async function getJson(url, options) {
    const res = await fetch(url, options);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }

  async function fromDogCeo(breed) {
    const data = await getJson(`https://dog.ceo/api/breed/${breed.dogCeo}/images/random`);
    if (data.status !== 'success' || !data.message) throw new Error('No image');
    return { src: data.message, credit: { label: 'Photo: Dog CEO', href: 'https://dog.ceo/dog-api/' } };
  }

  async function fromCatApi(breed) {
    const headers = CAT_API_KEY ? { 'x-api-key': CAT_API_KEY } : {};
    const data = await getJson(`https://api.thecatapi.com/v1/images/search?breed_ids=${breed.catApiId}&limit=1`, { headers });
    const image = Array.isArray(data) && data[0];
    // Reject untagged/random cats so a card never shows the wrong breed
    const isBreed = image && Array.isArray(image.breeds) && image.breeds.some(b => b.id === breed.catApiId);
    if (!isBreed || !image.url) throw new Error('No matching image');
    return { src: image.url, credit: { label: 'Photo: TheCatAPI', href: 'https://thecatapi.com/' } };
  }

  // The lead image of the breed's Wikipedia article. Commons files need
  // attribution, so the author and licence are looked up for the credit.
  async function fromWikipedia(breed) {
    const data = await getJson(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(breed.wikiTitle)}`);
    const src = data.thumbnail && data.thumbnail.source;
    if (!src) throw new Error('No image');
    const file = commonsFileName(src);
    return {
      src,
      // A larger standard-size thumbnail; the loader falls back to `src` if it fails
      srcLarge: src.replace(/\/\d+px-/, '/960px-'),
      credit: { label: 'Photo: Wikimedia Commons', href: file ? `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file)}` : data.content_urls.desktop.page },
      creditFile: file,
    };
  }

  function commonsFileName(thumbUrl) {
    const parts = new URL(thumbUrl).pathname.split('/');
    const i = parts.indexOf('thumb');
    const name = i >= 0 ? parts[i + 3] : parts[parts.length - 1];
    return name ? decodeURIComponent(name) : null;
  }

  // "Photo: Jane Doe · CC BY-SA 4.0 · Wikimedia Commons"
  async function wikimediaCredit(file) {
    const url = `https://en.wikipedia.org/w/api.php?action=query&prop=imageinfo&iiprop=extmetadata&format=json&origin=*&titles=File:${encodeURIComponent(file)}`;
    const data = await getJson(url);
    const page = Object.values(data.query.pages)[0];
    const meta = (page.imageinfo && page.imageinfo[0].extmetadata) || {};
    const artist = meta.Artist ? textFromHtml(meta.Artist.value) : '';
    const licence = meta.LicenseShortName ? textFromHtml(meta.LicenseShortName.value) : '';
    return ['Photo: ' + (artist || 'Wikimedia Commons'), licence, artist ? 'Wikimedia Commons' : ''].filter(Boolean).join(' · ');
  }

  // Commons metadata is HTML; only its text is ever shown
  function textFromHtml(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    doc.querySelectorAll('script, style').forEach(n => n.remove());
    const text = doc.body.textContent || '';
    const clean = text.replace(/\s+/g, ' ').trim();
    return clean.length > 60 ? clean.slice(0, 57) + '…' : clean;
  }

  function photoFor(species, breed) {
    const key = `${species.id}:${breed.name}`;
    if (!cache.has(key)) {
      const sources = [];
      if (species.photoSource === 'dogceo' && breed.dogCeo) sources.push(() => fromDogCeo(breed));
      if (species.photoSource === 'thecatapi' && breed.catApiId) sources.push(() => fromCatApi(breed));
      sources.push(() => fromWikipedia(breed));
      cache.set(key, (async () => {
        for (const source of sources) {
          try {
            return await source();
          } catch {
            // Try the next source
          }
        }
        return null;
      })());
    }
    return cache.get(key);
  }

  root.BreedPhotos = { photoFor, wikimediaCredit };
})(this);
