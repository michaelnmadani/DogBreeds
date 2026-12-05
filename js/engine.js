/* ============================================================
   BREED FINDER — engine.js
   Pure functions shared by the app and the tests: scoring, allergy
   filtering, and encoding answers into a short shareable code.
   ============================================================ */

(function (root) {
  const MAX_WEIGHT = 3;

  function maxScore(species) {
    return species.questions.length * MAX_WEIGHT;
  }

  function optionFor(species, questionId, value) {
    const q = species.questions.find(qq => qq.id === questionId);
    return q && q.options.find(o => o.value === value);
  }

  // The allergy answer carries a minWeight; breeds meeting it get a badge
  function isAllergyFriendly(species, breed) {
    const { question, answer } = species.allergy;
    const opt = optionFor(species, question, answer);
    return breed.traits[question][answer] >= opt.minWeight;
  }

  // An answer with a minWeight (e.g. allergies) rules out breeds scoring below it
  function isEligible(species, breed, answers) {
    return species.questions.every(q => {
      const opt = q.options.find(o => o.value === answers[q.id]);
      return !opt || opt.minWeight === undefined || breed.traits[q.id][opt.value] >= opt.minWeight;
    });
  }

  function scoreBreeds(species, answers) {
    const max = maxScore(species);
    return species.breeds
      .filter(breed => isEligible(species, breed, answers))
      .map(breed => {
        let score = 0;
        const matchedReasonKeys = [];
        species.questions.forEach(q => {
          const answer = answers[q.id];
          if (!answer) return;
          score += breed.traits[q.id][answer] || 0;
          const key = `${q.id}_${answer}`;
          if (breed.reasons[key]) matchedReasonKeys.push(key);
        });
        // Fall back to the breed's first reasons if none matched the answers
        const keys = matchedReasonKeys.length ? matchedReasonKeys : Object.keys(breed.reasons).slice(0, 2);
        const reasons = keys.slice(0, 3).map(k => breed.reasons[k]);
        return { breed, score, pct: Math.round((score / max) * 100), reasons };
      })
      .sort((a, b) => b.score - a.score);
  }

  // Answers ⇄ a compact code: one digit per question (the option's index)
  function encodeAnswers(species, answers) {
    return species.questions.map(q => q.options.findIndex(o => o.value === answers[q.id])).join('');
  }

  function decodeAnswers(species, code) {
    if (typeof code !== 'string' || !/^\d+$/.test(code) || code.length !== species.questions.length) return null;
    const answers = {};
    for (let i = 0; i < code.length; i++) {
      const opt = species.questions[i].options[Number(code[i])];
      if (!opt) return null;
      answers[species.questions[i].id] = opt.value;
    }
    return answers;
  }

  function isComplete(species, answers) {
    return species.questions.every(q => q.options.some(o => o.value === answers[q.id]));
  }

  // The answers go after the #: browsers never send that part of a URL to the
  // server, so they don't end up in the web host's access logs
  function shareUrl(baseUrl, speciesId, code) {
    const url = new URL(baseUrl);
    url.search = '';
    url.hash = new URLSearchParams({ pet: speciesId, a: code }).toString();
    return url.toString();
  }

  function shareText(species, results) {
    const lines = results.slice(0, 5).map((r, i) => `${i + 1}. ${r.breed.name} (${r.pct}% match)`);
    return `My top ${species.noun} breed matches from Breed Finder ${species.emoji}\n${lines.join('\n')}\nFind yours:`;
  }

  const api = { MAX_WEIGHT, maxScore, isAllergyFriendly, isEligible, scoreBreeds, encodeAnswers, decodeAnswers, isComplete, shareUrl, shareText };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.BreedEngine = api;
})(this);
