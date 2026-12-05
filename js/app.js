/* ============================================================
   BREED FINDER — app.js
   Screens, navigation and rendering. Every step is a history entry,
   so the browser (and Android) back button walks back through the
   quiz, and results live in the URL (?pet=cat&a=<code>) so they can
   be refreshed, bookmarked and shared.
   ============================================================ */

(function () {
  const Engine = window.BreedEngine;
  const Art = window.BreedArt;
  const SPECIES = window.BREED_DATA;
  const SITE_URL = 'https://michaelnmadani.github.io/DogBreeds/';
  const SITE_LABEL = 'michaelnmadani.github.io/DogBreeds';
  const TOP = 5;

  const $ = id => document.getElementById(id);
  const answers = { dog: {}, cat: {} };
  let current = null;

  // ── Navigation ──────────────────────────────────────────────────────────
  function urlFor(view) {
    const params = new URLSearchParams();
    if (view.pet) params.set('pet', view.pet);
    if (view.screen === 'results') params.set('a', view.code);
    const qs = params.toString();
    return qs ? `?${qs}` : location.pathname;
  }

  function go(view, { replace = false } = {}) {
    try {
      history[replace ? 'replaceState' : 'pushState'](view, '', urlFor(view));
    } catch {
      // Some file:// contexts refuse URL changes; navigation still works in memory
    }
    render(view);
  }

  function viewFromUrl() {
    const params = new URLSearchParams(location.search);
    const species = SPECIES[params.get('pet')];
    if (!species) return { screen: 'home' };
    const decoded = Engine.decodeAnswers(species, params.get('a'));
    if (decoded) return { screen: 'results', pet: species.id, code: params.get('a'), shared: true };
    return { screen: 'quiz', pet: species.id, q: 0 };
  }

  window.addEventListener('popstate', e => render(e.state || viewFromUrl()));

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
        showLoading(() => go({ screen: 'results', pet: species.id, code: Engine.encodeAnswers(species, answers[species.id]), shared: false }));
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

    const credit = el('a', 'photo-credit', found.credit.label, { href: found.credit.href, target: '_blank', rel: 'noopener' });
    container.appendChild(credit);
    if (found.creditFile) {
      window.BreedPhotos.wikimediaCredit(found.creditFile).then(label => { credit.textContent = label; }).catch(() => {});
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
    else if (current.screen === 'results' && !current.shared) go({ screen: 'quiz', pet: current.pet, q: SPECIES[current.pet].questions.length - 1 });
    else go({ screen: 'home' });
  });
  $('retakeBtn').addEventListener('click', () => startQuiz(current.pet));
  $('sharedTakeQuiz').addEventListener('click', () => startQuiz(current.pet));
  $('otherPetBtn').addEventListener('click', () => startQuiz(current.pet === 'dog' ? 'cat' : 'dog'));
  $('homeBtn').addEventListener('click', () => go({ screen: 'home' }));
  $('shareSheet').addEventListener('click', e => {
    if (e.target === e.currentTarget) e.currentTarget.close(); // tap outside to close
  });

  go(history.state || viewFromUrl(), { replace: true });

  if ('serviceWorker' in navigator && location.protocol === 'https:' && !window.BreedShare.isNative) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
