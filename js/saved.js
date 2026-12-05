/* ============================================================
   BREED FINDER — saved.js
   Your previous results, kept in local storage on this device.
   Nothing here is ever sent anywhere: there is no account and no
   server. The native apps also keep this storage out of iCloud and
   Google backups (ios/App/App/AppDelegate.swift and
   android/app/src/main/AndroidManifest.xml).
   ============================================================ */

(function (root) {
  const Engine = typeof module !== 'undefined' && module.exports ? require('./engine.js') : root.BreedEngine;
  const KEY = 'breedFinder.saved.v1';
  const MAX = 20;
  const own = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);

  // Storage can be missing or throw (private browsing, blocked site data)
  function defaultStore() {
    try {
      return root.localStorage || null;
    } catch {
      return null;
    }
  }

  // Only well-formed entries for a known quiz are kept, so damaged or
  // edited storage can never break the app
  function clean(speciesMap, entry) {
    if (!entry || typeof entry !== 'object' || typeof entry.pet !== 'string' || !own(speciesMap, entry.pet)) return null;
    if (!Engine.decodeAnswers(speciesMap[entry.pet], entry.code) || !Number.isFinite(entry.at)) return null;
    return { pet: entry.pet, code: entry.code, at: entry.at };
  }

  // Newest first
  function list(speciesMap, store = defaultStore()) {
    try {
      const raw = JSON.parse(store.getItem(KEY) || '[]');
      return Array.isArray(raw) ? raw.map(e => clean(speciesMap, e)).filter(Boolean).slice(0, MAX) : [];
    } catch {
      return [];
    }
  }

  function write(entries, store) {
    try {
      if (entries.length) store.setItem(KEY, JSON.stringify(entries));
      else store.removeItem(KEY);
      return true;
    } catch {
      return false;
    }
  }

  const same = (a, b) => a.pet === b.pet && a.code === b.code;

  // Taking a quiz again with the same answers moves that entry to the top
  function add(speciesMap, { pet, code, at = Date.now() }, store = defaultStore()) {
    const entry = clean(speciesMap, { pet, code, at });
    if (!entry || !store) return false;
    return write([entry, ...list(speciesMap, store).filter(e => !same(e, entry))].slice(0, MAX), store);
  }

  function remove(speciesMap, entry, store = defaultStore()) {
    return !!store && write(list(speciesMap, store).filter(e => !same(e, entry)), store);
  }

  function clear(store = defaultStore()) {
    return !!store && write([], store);
  }

  const api = { KEY, MAX, list, add, remove, clear };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.BreedSaved = api;
})(this);
