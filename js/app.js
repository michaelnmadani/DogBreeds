/* ============================================================
   BREED FINDER — app.js
   Screens, navigation and rendering. Every step is a history entry,
   so the browser (and Android) back button walks back through the
   quiz, and results live in the URL (#pet=cat&a=<code>) so they can
   be refreshed, bookmarked and shared. The answers sit after the #,
   which browsers never send to the web server, so they stay out of
   the host's logs. Finished quizzes are saved on this device only
   (js/saved.js).
   ============================================================ */

(function () {
  const Engine = window.BreedEngine;
  const Art = window.BreedArt;
  const SPECIES = window.BREED_DATA;
  const Saved = window.BreedSaved;
  // The public site (Vercel). The native apps share links to it.
  const SITE_URL = 'https://dog-breeds-omega.vercel.app/';
  const SITE_LABEL = 'dog-breeds-omega.vercel.app';
  const TOP = 5;
  const SAVED_PREVIEW = 3;

  const $ = id => document.getElementById(id);
  const answers = { dog: {}, cat: {} };
  let current = null;
  // Only the app's own species: a URL like #pet=__proto__ must not match Object's built-ins
  const speciesFor = id => (typeof id === 'string' && Object.prototype.hasOwnProperty.call(SPECIES, id) ? SPECIES[id] : null);

  // ── Navigation ──────────────────────────────────────────────────────────
  function urlFor(view) {
    const params = new URLSearchParams();
    if (view.pet) params.set('pet', view.pet);
    if (view.screen === 'results') params.set('a', view.code);
    const hash = params.toString();
    return location.pathname + (hash ? `#${hash}` : '');
  }

  // Views come from URLs (which anyone can edit) and the history: anything
  // that isn't a valid screen goes to the home screen
  function checkView(view) {
    const species = view && speciesFor(view.pet);
    if (!species) return { screen: 'home' };
    if (view.screen === 'quiz' && Number.isInteger(view.q) && view.q >= 0 && view.q < species.questions.length) return view;
    if (view.screen === 'results' && Engine.decodeAnswers(species, view.code)) return view;
    return { screen: 'home' };
  }

  function go(view, { replace = false } = {}) {
    view = checkView(view);
    try {
      history[replace ? 'replaceState' : 'pushState'](view, '', urlFor(view));
    } catch {
      // Some file:// contexts refuse URL changes; navigation still works in memory
    }
    render(view);
  }

  function viewFromUrl() {
    // Links from before the answers moved after the # used ?pet=…&a=…
    const params = new URLSearchParams(location.hash.slice(1) || location.search);
    const species = speciesFor(params.get('pet'));
    if (!species) return { screen: 'home' };
    if (Engine.decodeAnswers(species, params.get('a'))) return { screen: 'results', pet: species.id, code: params.get('a'), shared: true };
    return { screen: 'quiz', pet: species.id, q: 0 };
  }

  window.addEventListener('popstate', e => render(checkView(e.state || viewFromUrl())));

  // ── Rendering ───────────────────────────────────────────────────────────
  function showScreen(id) {
    for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== id;
  }

  function focusTitle(el) {
    window.scrollTo(0, 0);
    // Moving focus to the heading tells screen readers the page changed
    requestAnimationFrame(() => el.focus({ preventScroll: true }));
  }

  function render(view) {
    current = view;
    const species = SPECIES[view.pet];
    document.body.dataset.pet = view.pet || '';
    document.body.classList.toggle('in-quiz', view.screen === 'quiz');
    $('topBack').hidden = view.screen === 'home';
    $('progress').hidden = view.screen !== 'quiz';

    if (view.screen === 'quiz') return renderQuestion(species, view.q);
    if (view.screen === 'results') return renderResults(species, view);
    renderHome();
  }

  function renderHome() {
    document.title = 'Breed Finder — find your perfect dog or cat breed';
    $('dogCount').textContent = `${SPECIES.dog.breeds.length} breeds`;
    $('catCount').textContent = `${SPECIES.cat.breeds.length} breeds`;
    renderSaved();
    showScreen('screenHome');
    focusTitle(document.querySelector('#screenHome .screen-title'));
  }

  function renderQuestion(species, index) {
    const q = species.questions[index];
    const total = species.questions.length;
    const chosen = answers[species.id][q.id];
    document.title = `${capitalise(species.noun)} quiz · Question ${index + 1} of ${total} — Breed Finder`;

    $('progressText').textContent = `${index + 1} / ${total}`;
    setProgress(index, total);
    $('peek').innerHTML = Art[species.id]();
    $('questionCategory').textContent = q.category;
    $('questionCount').textContent = `Question ${index + 1} of ${total}`;
    $('questionText').textContent = q.text;

    const list = $('options');
    list.className = `options ${q.layout || ''}`;
    list.textContent = '';
    for (const opt of q.options) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'option';
      btn.dataset.value = opt.value;
      btn.setAttribute('aria-pressed', String(opt.value === chosen));
      btn.append(
        art('span', 'option-icon', Art.icon(opt.icon)),
        el('span', 'option-body', [el('span', 'option-label', opt.label), el('span', 'option-desc', opt.desc)]),
        checkMark(),
      );
      btn.addEventListener('click', () => choose(species, index, opt.value));
      list.appendChild(btn);
    }
    showScreen('screenQuiz');
    focusTitle($('questionText'));
  }

  let advancing = false;
  function choose(species, index, value) {
    if (advancing) return;
    const q = species.questions[index];
    answers[species.id][q.id] = value;
    for (const btn of $('options').children) btn.setAttribute('aria-pressed', String(btn.dataset.value === value));
    advancing = true;
    setTimeout(() => {
      advancing = false;
      if (index < species.questions.length - 1) {
        go({ screen: 'quiz', pet: species.id, q: index + 1 });
      } else {
        const code = Engine.encodeAnswers(species, answers[species.id]);
        const saved = Saved.add(SPECIES, { pet: species.id, code });
        showLoading(() => {
          go({ screen: 'results', pet: species.id, code, shared: false });
          if (saved) toast('Saved on this device');
        });
      }
    }, 220);
  }

  // One segment per question: answered ones are filled, the current one is highlighted
  function setProgress(index, total) {
    const bar = $('progressBar');
    bar.setAttribute('aria-valuemax', total);
    bar.setAttribute('aria-valuenow', index);
    bar.replaceChildren(...Array.from({ length: total }, (_, i) => el('span', `progress-seg${i < index ? ' done' : i === index ? ' current' : ''}`)));
  }

  function showLoading(done) {
    const total = $('progressBar').children.length;
    setProgress(total, total);
    showScreen('screenLoading');
    focusTitle(document.querySelector('#screenLoading .screen-title'));
    setTimeout(done, 750);
  }

  function renderResults(species, view) {
    const userAnswers = Engine.decodeAnswers(species, view.code);
    if (!userAnswers) return go({ screen: 'home' }, { replace: true });
    if (!view.shared) answers[species.id] = { ...userAnswers };
    const ranked = Engine.scoreBreeds(species, userAnswers);
    const allergic = userAnswers[species.allergy.question] === species.allergy.answer;
    const other = species.id === 'dog' ? SPECIES.cat : SPECIES.dog;

    document.title = `${view.shared ? 'Shared' : 'Your'} top ${species.noun} breeds — Breed Finder`;
    $('sharedBanner').hidden = !view.shared;
    $('resultsTitle').textContent = view.shared ? `Their top ${TOP} ${species.noun} breeds` : `Your top ${TOP} ${species.noun} breeds`;
    $('resultsLead').textContent = view.shared
      ? 'These breeds best matched their answers. Take the quiz to see your own matches.'
      : view.saved && Number.isFinite(view.at)
        ? `Your results from ${formatDate(view.at)}, saved on this device.`
        : 'Based on your answers, these breeds suit your lifestyle best.';
    $('resultsPet').innerHTML = Art[species.id]();
    $('otherPetBtn').textContent = `Try the ${other.noun} quiz`;
    $('adoptText').textContent = species.adopt;

    $('allergyCallout').hidden = !allergic;
    if (allergic) {
      $('allergyTitle').textContent = species.allergy.title + ' ';
      $('allergyIntro').textContent = species.allergy.intro;
      $('allergyTips').replaceChildren(...species.allergy.tips.map(t => el('li', null, t)));
    }

    $('results').replaceChildren(...ranked.slice(0, TOP).map((r, i) => breedCard(species, r, i + 1)));
    const more = ranked.slice(TOP, TOP * 2);
    $('moreBtn').hidden = more.length === 0;
    $('moreBtn').setAttribute('aria-expanded', 'false');
    $('moreBtn').textContent = `Show ${more.length} more matches`;
    $('moreResults').hidden = true;
    $('moreResults').replaceChildren();
    $('moreBtn').onclick = () => {
      const open = $('moreResults').hidden;
      if (open && !$('moreResults').children.length) {
        $('moreResults').replaceChildren(...more.map((r, i) => breedCard(species, r, TOP + i + 1)));
      }
      $('moreResults').hidden = !open;
      $('moreBtn').setAttribute('aria-expanded', String(open));
      $('moreBtn').textContent = open ? 'Show fewer matches' : `Show ${more.length} more matches`;
    };

    const openShare = () => window.BreedShare.openSheet(sharePayload(species, ranked, view.code), { toast });
    $('shareBtn').onclick = openShare;
    $('shareBtn2').onclick = openShare;

    showScreen('screenResults');
    focusTitle($('resultsTitle'));
  }

  function sharePayload(species, ranked, code) {
    const base = !window.BreedShare.isNative && /^https?:$/.test(location.protocol) ? new URL('./', location.href).toString() : SITE_URL;
    return {
      title: `My top ${species.noun} breeds`,
      subject: `My top ${species.noun} breed matches`,
      text: Engine.shareText(species, ranked),
      url: Engine.shareUrl(base, species.id, code),
      card: { pet: species.id, noun: species.noun, results: ranked, siteLabel: SITE_LABEL },
    };
  }

  // ── Breed card ──────────────────────────────────────────────────────────
  function breedCard(species, result, rank) {
    const { breed, pct, reasons } = result;
    const photo = el('div', 'breed-photo loading', [
      el('span', `rank${rank === 1 ? ' rank-top' : ''}`, rank === 1 ? ['1', el('small', null, 'Best match')] : String(rank)),
      art('div', 'placeholder', Art[species.id]()),
    ]);
    const tags = el('ul', 'tags', null, { 'aria-label': 'Traits' });
    if (Engine.isAllergyFriendly(species, breed)) tags.appendChild(el('li', 'tag tag-allergy', species.allergy.badge));
    for (const t of breed.tags) tags.appendChild(el('li', 'tag', t));

    const card = el('li', 'breed-card', [
      photo,
      el('div', 'breed-body', [
        el('div', 'breed-top', [el('h2', 'breed-name', breed.name), matchRing(pct)]),
        tags,
        el('p', 'reasons-title', 'Why this breed suits you'),
        el('ul', 'reasons', reasons.map(r => el('li', null, [art('span', 'reason-check', Art.ui('check')), el('span', null, r)]))),
        el('div', 'note', [art('span', 'note-icon', Art.icon('health')), el('p', null, [el('strong', null, 'Good to know: '), breed.note])]),
      ]),
    ]);
    loadPhoto(species, breed, photo);
    return card;
  }

  async function loadPhoto(species, breed, container) {
    const found = await window.BreedPhotos.photoFor(species, breed);
    if (!found) return container.classList.remove('loading');
    const img = new Image();
    img.alt = `A ${breed.name}`;
    img.decoding = 'async';
    const candidates = [found.srcLarge, found.src].filter(Boolean);
    img.onload = () => {
      container.classList.remove('loading');
      img.classList.add('loaded');
    };
    img.onerror = () => {
      candidates.shift();
      if (candidates.length) img.src = candidates[0];
      else container.classList.remove('loading');
    };
    img.src = candidates[0];
    container.appendChild(img);

    const credit = el('a', 'photo-credit', found.credit.label, { href: found.credit.href, target: '_blank', rel: 'noopener noreferrer' });
    container.appendChild(credit);
    if (found.creditFile) {
      window.BreedPhotos.wikimediaCredit(found.creditFile).then(label => { credit.textContent = label; }).catch(() => {});
    }
  }

  // ── Saved results (this device only) ────────────────────────────────────
  let showAllSaved = false;
  function renderSaved() {
    const entries = Saved.list(SPECIES);
    $('saved').hidden = entries.length === 0;
    $('savedList').replaceChildren(...(showAllSaved ? entries : entries.slice(0, SAVED_PREVIEW)).map(savedItem));
    $('savedMore').hidden = entries.length <= SAVED_PREVIEW;
    $('savedMore').setAttribute('aria-expanded', String(showAllSaved));
    $('savedMore').textContent = showAllSaved ? 'Show fewer' : `Show all ${entries.length}`;
  }

  function savedItem(entry) {
    const species = SPECIES[entry.pet];
    const [top] = Engine.scoreBreeds(species, Engine.decodeAnswers(species, entry.code));
    const when = formatDate(entry.at);
    const open = el('button', 'saved-open', [
      art('span', 'saved-art', Art[species.id]()),
      el('span', 'saved-body', [
        el('span', 'saved-name', top ? top.breed.name : `${capitalise(species.noun)} results`),
        el('span', 'saved-meta', `${capitalise(species.noun)} quiz · ${when}`),
      ]),
      art('span', 'saved-go', Art.ui('next')),
    ], { type: 'button' });
    open.addEventListener('click', () => go({ screen: 'results', pet: entry.pet, code: entry.code, at: entry.at, shared: false, saved: true }));
    const remove = el('button', 'icon-btn saved-remove', art('span', null, Art.ui('close')), { type: 'button', 'aria-label': `Remove the ${species.noun} result from ${when}` });
    remove.addEventListener('click', () => {
      Saved.remove(SPECIES, entry);
      renderSaved();
      ($('savedList').querySelector('.saved-open') || $('dogCount').closest('button')).focus();
      toast('Removed from this device');
    });
    return el('li', 'saved-item', [open, remove]);
  }

  // "5 Dec, 14:03" this year, "5 Dec 2025" before that
  function formatDate(at) {
    const date = new Date(at);
    const thisYear = date.getFullYear() === new Date().getFullYear();
    try {
      return date.toLocaleString(undefined, thisYear ? { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' } : { day: 'numeric', month: 'short', year: 'numeric' });
    } catch {
      return date.toDateString();
    }
  }

  // ── Helpers ─────────────────────────────────────────────────────────────
  function el(tag, className, children, attrs) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (attrs) for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    if (children != null) node.append(...(Array.isArray(children) ? children : [children]));
    return node;
  }

  // An element holding artwork from js/art.js (static, trusted SVG markup)
  function art(tag, className, markup) {
    const node = el(tag, className, null, { 'aria-hidden': 'true' });
    node.innerHTML = markup;
    return node;
  }

  const checkMark = () => art('span', 'option-check', Art.ui('check'));

  // Circular gauge showing how well the breed matches
  function matchRing(pct) {
    const r = 25;
    const around = 2 * Math.PI * r;
    const ring = el('span', 'match');
    ring.innerHTML = `<svg viewBox="0 0 60 60" aria-hidden="true"><circle class="match-track" cx="30" cy="30" r="${r}" fill="none" stroke-width="7"/><circle class="match-value" cx="30" cy="30" r="${r}" fill="none" stroke-width="7" stroke-linecap="round" stroke-dasharray="${(around * pct / 100).toFixed(1)} ${around.toFixed(1)}" transform="rotate(-90 30 30)"/></svg>`;
    ring.append(el('span', 'match-text', `${pct}%`));
    return el('div', 'match-wrap', [ring, el('span', 'match-label', 'match')]);
  }

  const capitalise = s => s.charAt(0).toUpperCase() + s.slice(1);

  let toastTimer;
  function toast(message) {
    const t = $('toast');
    t.textContent = message;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
  }

  function startQuiz(pet) {
    answers[pet] = {};
    go({ screen: 'quiz', pet, q: 0 });
  }

  // ── Wiring ──────────────────────────────────────────────────────────────
  // Fill in the artwork placeholders in index.html
  for (const node of document.querySelectorAll('[data-art]')) node.innerHTML = Art[node.dataset.art]();
  for (const node of document.querySelectorAll('[data-icon]')) node.innerHTML = Art.icon(node.dataset.icon);
  for (const node of document.querySelectorAll('[data-ui]')) node.innerHTML = Art.ui(node.dataset.ui);
  for (const node of document.querySelectorAll('[data-art], [data-icon], [data-ui]')) node.setAttribute('aria-hidden', 'true');

  for (const btn of document.querySelectorAll('[data-pet-choice]')) {
    btn.addEventListener('click', () => startQuiz(btn.dataset.petChoice));
  }
  $('brandLink').addEventListener('click', e => {
    e.preventDefault();
    go({ screen: 'home' });
  });
  $('topBack').addEventListener('click', () => {
    if (current.screen === 'quiz' && current.q > 0) history.back();
    else if (current.screen === 'results' && !current.shared && !current.saved) go({ screen: 'quiz', pet: current.pet, q: SPECIES[current.pet].questions.length - 1 });
    else go({ screen: 'home' });
  });
  $('retakeBtn').addEventListener('click', () => startQuiz(current.pet));
  $('sharedTakeQuiz').addEventListener('click', () => startQuiz(current.pet));
  $('otherPetBtn').addEventListener('click', () => startQuiz(current.pet === 'dog' ? 'cat' : 'dog'));
  $('homeBtn').addEventListener('click', () => go({ screen: 'home' }));
  $('savedMore').addEventListener('click', () => {
    showAllSaved = !showAllSaved;
    renderSaved();
  });
  $('savedClear').addEventListener('click', () => {
    if (!window.confirm('Remove all saved results from this device?')) return;
    Saved.clear();
    renderSaved();
    $('dogCount').closest('button').focus();
    toast('Saved results removed');
  });
  $('shareSheet').addEventListener('click', e => {
    if (e.target === e.currentTarget) e.currentTarget.close(); // tap outside to close
  });

  go(history.state || viewFromUrl(), { replace: true });

  if ('serviceWorker' in navigator && location.protocol === 'https:' && !window.BreedShare.isNative) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
