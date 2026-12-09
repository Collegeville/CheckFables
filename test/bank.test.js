'use strict';
// CheckFables checks: the content rules, the arithmetic and summary-number checks, the invented
// names, the drawing of each exchange, the two banks, and the published site (reviewed only).
const test = require('node:test');
const assert = require('node:assert/strict');
const { mkdtempSync, writeFileSync, readFileSync, cpSync, existsSync, rmSync } = require('node:fs');
const { join } = require('node:path');
const { tmpdir } = require('node:os');
const Fables = require('../fables-core/fables.js');
const { loadContent } = require('../tools/content.js');
const { checkQuestion, renderExchange } = require('../tools/checks.js');
const { build, buildBank, loadBank, FILES } = require('../tools/build-bank.js');

const ROOT = join(__dirname, '..');
const load = (root = ROOT) => loadContent(root, { checkQuestion });

test('the committed content passes every check', () => {
  assert.deepEqual(load().errors, []);
});

// A copy of the content with one question's YAML edited as text.
function withEdit(file, id, edit) {
  const root = mkdtempSync(join(tmpdir(), 'checkfables-'));
  cpSync(join(ROOT, 'content'), join(root, 'content'), { recursive: true });
  const path = join(root, 'content', 'questions', file);
  const text = readFileSync(path, 'utf8');
  const start = text.indexOf(`- id: ${id}\n`);
  const end = text.indexOf('\n- id: ', start + 1);
  const block = text.slice(start, end < 0 ? undefined : end);
  writeFileSync(path, text.replace(block, edit(block)));
  try { return load(root).errors; } finally { rmSync(root, { recursive: true }); }
}

test('the shared rules: a source, one best answer, a known type', () => {
  assert.deepEqual(withEdit('advice.yml', 'ad-001', (b) => b), []);
  assert.ok(withEdit('advice.yml', 'ad-001', (b) => b.replace('sources: [tsa-liquids]', 'sources: []')).some((e) => /no source/.test(e)));
  assert.ok(withEdit('advice.yml', 'ad-001', (b) => b.replace('type: advice', 'type: hunch')).some((e) => /unknown type/.test(e)));
  assert.ok(withEdit('advice.yml', 'ad-001', (b) => b.replace('reviewed_by: MAH', 'reviewed_by: ""')).some((e) => /needs reviewed_by/.test(e)));
  assert.ok(withEdit('advice.yml', 'ad-001', (b) => b.replace('    - text: "Nothing; that is the whole rule."', '    - text: "Nothing; that is the whole rule."\n      best: true')).some((e) => /exactly one choice/.test(e)));
});

test('the arithmetic is computed: a wrong claim, or a wrong figure the AI never gave, stops the build', () => {
  assert.ok(withEdit('arithmetic.yml', 'ar-001', (b) => b.replace('equals: 600', 'equals: 610')).some((e) => /arithmetic is wrong/.test(e)));
  assert.ok(withEdit('arithmetic.yml', 'ar-001', (b) => b.replace('not: 500', 'not: 600')).some((e) => /arithmetic is wrong/.test(e)), 'not: the right total');
  assert.ok(withEdit('arithmetic.yml', 'ar-001', (b) => b.replace('The total comes to $500.', 'The total comes to $510.').replace('not: 500', 'not: 520')).some((e) => /not in the AI's answer|not in the question's text/.test(e)));
  assert.ok(withEdit('arithmetic.yml', 'ar-001', (b) => b.replace(/    - sum: \[420, 85, 60, 35\]\n      not: 500\n/, '')).some((e) => /plants a wrong figure/.test(e)));
});

test('a summary\'s numbers come from its source text, or from a claim computed from it', () => {
  assert.ok(withEdit('summary.yml', 'su-005', (b) => b.replace('Complaints rose 25%', 'Complaints rose 30%')).some((e) => /the number 30 in the AI's summary/.test(e)));
  assert.ok(withEdit('summary.yml', 'su-003', (b) => b.replace(/    - difference: \[240, 180\]\n      equals: 60\n/, '')).some((e) => /the number 60 in the AI's summary/.test(e)));
  assert.ok(withEdit('summary.yml', 'su-002', (b) => b.replace(/    given: .*\n/, '')).some((e) => /needs the source text/.test(e)));
});

test('everything is invented: no AI tool names, no real domains, invented names listed', () => {
  assert.ok(withEdit('advice.yml', 'ad-001', (b) => b.replace('asked an AI about liquids', 'asked ChatGPT about liquids')).some((e) => /no AI tool or company names/.test(e)));
  assert.ok(withEdit('source.yml', 'so-001', (b) => b.replace('https://doi.example.org/', 'https://doi.org/')).some((e) => /"doi\.org" is not an invented one/.test(e)));
  assert.ok(withEdit('source.yml', 'so-001', (b) => b.replace(/  invented: .*\n/, '')).some((e) => /lists its invented names/.test(e)));
  assert.ok(withEdit('source.yml', 'so-001', (b) => b.replace('invented: [Marlowe-Quill,', 'invented: [Someone Else, Marlowe-Quill,')).some((e) => /"Someone Else" is not in the question/.test(e)));
  assert.ok(withEdit('confident-tone.yml', 'ct-001', (b) => b.replace(/      - "I think the 2 kg bag.*\n/, '')).some((e) => /shows two answers/.test(e)));
});

test('each exchange is a labeled drawing, every value escaped', () => {
  const html = renderExchange({ context: 'email', task: '<b>Sum</b> this', given: 'a & b', answers: ['one', 'two'] });
  assert.ok(html.includes('Illustration: email'));
  assert.ok(!html.includes('<b>') && html.includes('&lt;b&gt;') && html.includes('a &amp; b'));
  assert.ok(html.includes('Answer A') && html.includes('Answer B'));
  for (const q of load().questions) {
    const h = renderExchange(q.exchange);
    assert.ok(/Illustration:/.test(h), q.id);
    assert.ok(!/<(input|form|button|script|a)\b/i.test(h), `${q.id} has a live control or link`);
  }
});

test('the committed banks are what the builder makes', () => {
  const built = JSON.parse(JSON.stringify(build()));
  assert.deepEqual(loadBank(FILES.bank.file, FILES.bank.variable), built.bank);
  assert.deepEqual(loadBank(FILES.preview.file, FILES.preview.variable), built.preview);
});

test('the published bank holds reviewed questions only; the preview holds every question', () => {
  const { content } = build();
  const bank = loadBank(FILES.bank.file, FILES.bank.variable);
  const preview = loadBank(FILES.preview.file, FILES.preview.variable);
  const parts = (b) => [...b.daily.flatMap((d) => d.parts), ...b.unlimited];
  assert.ok(parts(bank).every((p) => p.review === 'reviewed'));
  assert.equal(preview.unlimited.length, content.questions.length);
  for (const p of parts(preview)) {
    assert.ok(p.researchShows && p.moral && p.sources.length, p.id);
    assert.ok(Number.isInteger(p.answer) && p.answer < p.choices.length, p.id);
  }
});

test('at launch, reviewed questions make a valid bank, and a played day never changes', () => {
  const { content } = build();
  const reviewed = content.questions.map((q) => ({ ...q, review: 'reviewed', reviewed_by: 'test' }));
  const opts = { firstDay: '2027-01-04', committed: null, name: 'test' };
  const first = buildBank(reviewed, content, { ...opts, today: '2027-01-04' });
  assert.deepEqual(Fables.validateBank(first), { ok: true, errors: [] });
  const tomorrow = buildBank(reviewed, content, { ...opts, today: '2027-01-05', committed: first });
  assert.deepEqual(tomorrow, first);
});

test('the published site never holds the preview, the review page or the content', () => {
  const out = mkdtempSync(join(tmpdir(), 'checkfables-site-'));
  try {
    const { siteBuilder } = require('../fables-core/build-site.js');
    siteBuilder({ root: ROOT, bank: 'CHECKFABLES_BANK' }).buildSite('2026-12-14', out);
    assert.ok(existsSync(join(out, 'index.html')));
    for (const f of ['preview.html', 'review.html', join('puzzles', 'preview.js'), 'content']) assert.ok(!existsSync(join(out, f)), f);
  } finally {
    rmSync(out, { recursive: true });
  }
});

test('the game script parses', () => {
  assert.doesNotThrow(() => new Function(readFileSync(join(ROOT, 'game.js'), 'utf8')));
});

test('the vendored core matches its VERSION', () => {
  assert.equal(Fables.VERSION, readFileSync(join(ROOT, 'fables-core', 'VERSION'), 'utf8').trim());
});
