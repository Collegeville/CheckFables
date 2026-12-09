// CheckFables' own checks and drawings, beyond the shared rules in tools/content.js.
//
// Every question shows an `exchange`: a short everyday task someone gave an AI, the text it was
// given (if any), and the AI's answer, all invented for the puzzle. It is drawn as a small,
// plainly labeled illustration. The AI is never named.
//
//   exchange:
//     context: travel            (email, meeting notes, travel, spreadsheet, recipe, contract,
//                                 shopping, presentation: shown as a label)
//     task: "What was asked."
//     given: "The text the AI was given."     (optional; the summary type needs it)
//     answer: "The AI's answer."              (or answers: [two answers], shown as A and B)
//   arithmetic:                  (optional; ResearchFables' arithmetic claims, see content.js)
//     - sum: [420, 85, 60, 35]
//       not: 500                 (the AI's wrong total)
//
// Rules the build enforces on every question:
//   - an exchange with a context, a task, and one answer or two
//   - no AI tool or company names anywhere in the question
//   - every domain named is invented: example.com, example.net, example.org (or a name under
//     them), or a name ending in .example, .test or .invalid (reserved by RFC 2606 and RFC 6761)
//   - every arithmetic claim is true when computed, and every number in it is in the question's
//     own text (or comes out of another claim)
//   - the arithmetic type plants a wrong figure: a not: claim whose value is in the AI's answer
//   - the summary type has the source text (`given`), and every number in the AI's summary is in
//     that text, or comes out of a claim computed from it (a flipped number is planted that way)
//   - the confident-tone type shows two answers
//   - the source type lists its invented names in `invented`, each found in the question, so the
//     reviewer can confirm none is a real person, journal or organization
'use strict';
const { checkArithmetic, numbersIn } = require('./content.js');

const CONTEXTS = ['email', 'meeting notes', 'travel', 'spreadsheet', 'recipe', 'contract', 'shopping', 'presentation'];
// AI tools and the companies that make them: the AI in a puzzle is never named.
const TOOL_NAMES = /\b(ChatGPT|GPT-?\d\w*|OpenAI|Claude|Anthropic|Gemini|Bard|Copilot|Llama|Mistral|Perplexity|DeepSeek|Grok|xAI|Siri|Alexa)\b/i;
const RESERVED = /(^|\.)(example\.(com|net|org)|[a-z0-9-]+\.(example|test|invalid))$/i;
// A domain name in running text: two or more labels, the last of two or more letters. Numbers
// such as 3.4 are not domains.
const DOMAIN = /\b(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}\b/gi;
const NOT_DOMAINS = /^(e\.g|i\.e|etc|a\.m|p\.m|U\.S|Dr|Mr|Ms)$/i;

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const answersOf = (x) => (x?.answers ? x.answers : x?.answer != null ? [x.answer] : []);

// Every piece of text a question shows.
function textOf(q) {
  const x = q.exchange ?? {};
  return [q.prompt, q.ask, q.research_shows, q.note, q.moral, ...(q.choices ?? []).map((c) => c?.text),
    x.context, x.task, x.given, ...answersOf(x)].filter(Boolean).join(' \n ');
}

function domainsIn(text) {
  const out = [];
  for (const m of String(text).matchAll(/https?:\/\/[^\s"'<>)]+/g)) {
    const h = (() => { try { return new URL(m[0]).hostname; } catch { return null; } })();
    if (h && /[a-z]/i.test(h)) out.push(h);
  }
  const rest = String(text).replace(/https?:\/\/[^\s"'<>)]+/g, ' ');
  for (const m of rest.matchAll(DOMAIN)) if (!NOT_DOMAINS.test(m[0])) out.push(m[0].toLowerCase());
  return out;
}

// One exchange as the game shows it: an HTML string, every value escaped.
function renderExchange(x) {
  const para = (s) => String(s).split(/\n\s*\n/).map((p) => `<p>${esc(p.trim())}</p>`).join('');
  const answers = answersOf(x);
  const answerBlocks = answers.length === 1
    ? `<div class="cf-answer"><p class="cf-label">The AI's answer</p>${para(answers[0])}</div>`
    : answers.map((a, i) => `<div class="cf-answer"><p class="cf-label">Answer ${'AB'[i]}</p>${para(a)}</div>`).join('');
  return `<div class="cf-exchange"><p class="cf-tag">Illustration: ${esc(x.context)} · an invented task and AI answer</p>`
    + `<div class="cf-task"><p class="cf-label">The task</p>${para(x.task)}</div>`
    + (x.given ? `<div class="cf-given"><p class="cf-label">The text it was given</p>${para(x.given)}</div>` : '')
    + answerBlocks + '</div>';
}

function checkQuestion(q) {
  const errors = [];
  const x = q.exchange;
  const text = textOf(q);
  if (!x || typeof x !== 'object') errors.push('every question needs an exchange: the task and the AI\'s answer');
  else {
    if (!CONTEXTS.includes(x.context)) errors.push(`exchange context must be one of ${CONTEXTS.join(', ')}`);
    if (!x.task) errors.push('the exchange needs a task');
    const answers = answersOf(x);
    if (x.answer != null && x.answers) errors.push('give answer or answers, not both');
    if (answers.length < 1 || answers.length > 2 || answers.some((a) => !a)) errors.push('the exchange needs one answer, or two');
    if (q.type === 'confident-tone' && answers.length !== 2) errors.push('a confident-tone question shows two answers');
    if (q.type === 'summary' && !x.given) errors.push('a summary question needs the source text, in given');
  }
  const tool = TOOL_NAMES.exec(text);
  if (tool) errors.push(`no AI tool or company names ("${tool[0]}"); the AI is never named`);
  for (const d of new Set(domainsIn(text))) if (!RESERVED.test(d)) errors.push(`the domain "${d}" is not an invented one (use example.org, a name under it, or a name ending in .example, .test or .invalid)`);

  // Arithmetic claims, on any question. A claim's numbers must be shown, or come out of another claim.
  const claims = Array.isArray(q.arithmetic) ? q.arithmetic : [];
  if (q.arithmetic && !Array.isArray(q.arithmetic)) errors.push('arithmetic must be a list of claims');
  const shown = new Set(numbersIn(text));
  const results = claims.flatMap((c) => ('equals' in c ? [c.equals] : []));
  const planted = [];
  for (const claim of claims) {
    const r = checkArithmetic(claim);
    if (r.problem) { errors.push(r.problem); continue; }
    if (!r.ok) errors.push(`arithmetic is wrong: ${r.said}`);
    for (const n of r.numbers) if (!shown.has(n) && !results.includes(n)) errors.push(`the number ${n} in an arithmetic claim is not in the question's text`);
    if ('not' in claim) planted.push(claim.not);
  }
  const answerText = answersOf(x).join(' ');
  if (q.type === 'arithmetic') {
    if (!planted.length) errors.push('an arithmetic question plants a wrong figure: add a claim with not: (the AI\'s wrong number)');
    else if (!planted.some((n) => numbersIn(answerText).includes(n))) errors.push('the wrong figure in a not: claim is not in the AI\'s answer');
  }

  // A summary's numbers: each one is in the source text, or computed from it by a claim.
  if (q.type === 'summary' && x?.given) {
    const inGiven = new Set(numbersIn(x.given));
    const computed = new Set(claims.filter((c) => 'equals' in c && !checkArithmetic(c).problem).map((c) => c.equals));
    const notted = new Set(planted);
    for (const n of numbersIn(answerText)) {
      if (!inGiven.has(n) && !computed.has(n) && !notted.has(n)) errors.push(`the number ${n} in the AI's summary is not in the source text and no claim computes it`);
    }
  }

  if (q.type === 'source') {
    const names = Array.isArray(q.invented) ? q.invented : [];
    if (!names.length) errors.push('a source question lists its invented names (authors, journals, organizations) in invented');
    for (const n of names) if (!text.includes(n)) errors.push(`the invented name "${n}" is not in the question`);
  }
  return errors;
}

module.exports = { checkQuestion, renderExchange, domainsIn, textOf, CONTEXTS, RESERVED, TOOL_NAMES };
