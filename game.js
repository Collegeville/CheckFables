// CheckFables: is the AI's answer right? Built on FablesCore, which does the page shell, daily
// pick, weekly ramp, Unlimited, sharing, streaks, Stats and Help. This file supplies the settings,
// how a question is drawn (with its illustration of the task and the AI's answer), how an answer
// is checked, and the "Why" explanation with its sources.
//
// index.html plays puzzles/bank.js (reviewed questions only). preview.html plays
// puzzles/preview.js (drafts included) under its own saved data, so trying drafts never touches
// real results. Drafts are marked on screen.
(function () {
  'use strict';
  const PREVIEW = window.CHECKFABLES_PREVIEW ?? null;
  const bank = PREVIEW ?? window.CHECKFABLES_BANK;
  const TYPES = bank.types ?? {};
  const STYLES = bank.styles ?? {};

  function el(tag, attrs = {}, ...children) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
      else node.setAttribute(k, v === true ? '' : v);
    }
    node.append(...children.flat().filter((c) => c != null && c !== false));
    return node;
  }

  const typeName = (q) => TYPES[q.type]?.name ?? q.type;
  // An illustration of the task and the AI's answer, drawn by tools/build-bank.js from the
  // question (tools/checks.js escapes every value).
  const sceneFor = (sc) => {
    const holder = document.createElement('figure');
    holder.className = 'cf-figure';
    holder.innerHTML = sc.html;
    return holder;
  };
  const badge = (q) => el('p', { class: 'cf-meta' },
    el('span', { class: 'cf-badge', 'aria-hidden': 'true' }, TYPES[q.type]?.badge ?? ''),
    el('span', {}, `${typeName(q)} · ${STYLES[q.style]?.name ?? q.style}`),
    q.review === 'draft' ? el('span', { class: 'cf-draft' }, 'Draft, not yet reviewed') : null);

  Fables.start({
    game: {
      id: PREVIEW ? 'checkfables-preview' : 'checkfables',
      name: 'CheckFables',
      tagline: 'Is the AI\'s answer right?',
      icon: 'icons/icon.svg',
      color: '#9f1239',
      colorDark: '#fda4af',
      year: 2026,
      maxAttempts: 2,
      url: 'https://collegeville.github.io/CheckFables/',
      feedbackUrl: 'https://github.com/Collegeville/CheckFables/issues/new?title=Puzzle%20{id}%20({serial})',
      version: bank.version, // stamped by the publish; none when opened from disk
      conceptLabels: Object.fromEntries(Object.entries(TYPES).map(([id, t]) => [id, t.name])),
      levelLabels: Object.fromEntries(Object.values(STYLES).map((s) => [s.level, s.name])),
      help: `
        <h2>How to play</h2>
        <p>Each day brings three or four short puzzles. Each one shows an everyday task someone gave
        an AI, such as totaling a budget, summarizing meeting notes or finding a source, and the
        AI's answer, with one thing wrong. Tap the answer you think is best. You get two tries when
        there are four choices, one when there are fewer.</p>
        <p>Puzzles come in three styles: <strong>what's wrong?</strong> asks you to find the flaw;
        <strong>which to trust</strong> shows two answers, one sure and one hedged; and
        <strong>check first</strong> asks for the quickest check that would catch the problem.</p>
        <p>Every task, answer, person, journal, company and web address is invented for the
        puzzle, and no AI tool is named. The arithmetic in every puzzle is checked by code.</p>
        <p>After each puzzle, <strong>Why</strong> explains the answer and names its source, such
        as NIST's guidance on generative AI or a university library's advice, with a link.</p>
        ${PREVIEW ? '<p><strong>This is the preview.</strong> It plays every question, drafts included, and keeps its results apart from the real game.</p>' : ''}`,
      about: `
        <h2>Why these puzzles</h2>
        <p>AI answers arrive fluent and sure of themselves, and most of the time they're close.
        Checking them is now an everyday professional skill: noticing the total that doesn't add
        up, the citation that doesn't exist, the summary that dropped a condition. CheckFables
        keeps that habit sharp, a few puzzles a day. It is for practice and fun, never for
        grading.</p>
        <h2>What you'll learn</h2>
        <ol>
          <li><strong>The arithmetic:</strong> budgets, conversions and percent changes; do the sum.</li>
          <li><strong>The source:</strong> citations, quotes and cases that may not exist as given.</li>
          <li><strong>The summary:</strong> overclaims, dropped conditions and flipped numbers.</li>
          <li><strong>The advice:</strong> the missing caveat, date or "check with an expert".</li>
          <li><strong>The confident tone:</strong> trusting reasons you can check, not how sure an answer sounds.</li>
        </ol>
        <p>Every question traces to a named source, such as NIST or a university library, and every
        number is checked by code. Every example is invented.</p>`,
    },

    bank,

    render(q, area, play) {
      const choices = el('ol', { class: 'cf-choices', 'aria-label': 'Choices' }, q.choices.map((text, i) => {
        const reveal = play.done && i === q.answer;
        const tried = play.answers.includes(i) && !reveal;
        return el('li', {}, el('button', {
          type: 'button',
          class: `cf-choice${tried ? ' tried' : ''}${reveal ? ' is-answer' : ''}`,
          disabled: play.done || play.answers.includes(i),
          'aria-label': `${'ABCD'[i]}: ${text}${tried && !reveal ? ', already tried' : ''}${reveal ? ', the best answer' : ''}`,
          onclick: () => play.submit(i),
        }, el('span', { class: 'cf-letter', 'aria-hidden': 'true' }, 'ABCD'[i]), el('span', {}, text)));
      }));
      area.append(
        badge(q),
        el('div', { class: `cf-card cf-${q.style}` }, el('p', { class: 'cf-lead' }, q.lead), el('p', { class: 'cf-prompt' }, q.prompt), q.scene ? sceneFor(q.scene) : null),
        el('p', { class: 'cf-ask' }, q.ask),
        choices,
      );
    },

    check(q, answer) {
      return answer === q.answer ? { correct: true, mark: 'hit' } : { correct: false, mark: 'miss' };
    },

    conceptOf: (q) => q.type,

    // "Why": the explanation and its named sources, after each question.
    resultNote(q, { screen }) {
      if (screen !== 'puzzle' || !q.researchShows) return [];
      return [el('section', { class: 'cf-shows', 'aria-label': 'Why' },
        el('h3', {}, 'Why'),
        el('p', {}, q.researchShows),
        q.note ? el('p', { class: 'cf-note' }, q.note) : null,
        el('ul', { class: 'cf-sources' }, q.sources.map((s) => el('li', {},
          el('span', {}, s.citation, ' '),
          el('a', { href: s.url, target: '_blank', rel: 'noopener' }, 'Read the source'),
          s.checked ? el('span', { class: 'cf-checked' }, ` (policy checked ${s.checked})`) : null))))];
    },
  });
})();
