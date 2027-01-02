import test from 'node:test';
import assert from 'node:assert/strict';
import { collectTags, filterVaultNotes, getSummary, inferNoteTitle, normalizeImportedNotes, textFromTree } from './vault.js';

const notes = [
  { id: 'older', title: 'Nmap basics', category: 'networks', status: 'mastered', tags: ['Nmap', 'Linux'], content: 'Scan ports', updatedAt: '2026-01-01T00:00:00Z' },
  { id: 'newer', title: 'Nginx proxy', category: 'linux', status: 'learning', tags: ['Linux', 'Nginx'], content: 'proxy_pass', updatedAt: '2026-02-01T00:00:00Z' },
];

test('collectTags returns unique sorted tags from safe array fields', () => {
  assert.deepEqual(collectTags([...notes, { tags: 'not-an-array' }]), ['Linux', 'Nginx', 'Nmap']);
});

test('filterVaultNotes combines category, status, tag, and content search and sorts newest first', () => {
  assert.deepEqual(filterVaultNotes(notes).map((note) => note.id), ['newer', 'older']);
  assert.deepEqual(filterVaultNotes(notes, { category: 'linux', status: 'learning', tag: 'Nginx', query: 'proxy' }).map((note) => note.id), ['newer']);
  assert.deepEqual(filterVaultNotes(notes, { query: 'شبكات', categoryLabels: { networks: 'شبكات' } }).map((note) => note.id), ['older']);
  assert.deepEqual(filterVaultNotes(notes, { query: 'missing' }), []);
});

test('getSummary removes Markdown markers and trims long excerpts', () => {
  assert.equal(getSummary('## ملاحظة\n\nنص مع `كود`.'), 'ملاحظة نص مع كود.');
  const summary = getSummary(`الفكرة ${'مفيدة '.repeat(40)}`);
  assert.equal(summary.length, 127);
  assert.equal(summary.endsWith('…'), true);
});

test('inferNoteTitle creates a readable title from pasted Markdown or plain text', () => {
  assert.equal(inferNoteTitle('\n## **ملاحظة عن `Nmap`**\n\nالتفاصيل'), 'ملاحظة عن Nmap');
  assert.equal(inferNoteTitle('  نص عادي طويل\nتكملة'), 'نص عادي طويل');
  assert.equal(inferNoteTitle('```bash\nls -la\n```'), 'ls -la');
  assert.equal(inferNoteTitle('   '), 'مقتطف برمجي');
});

test('textFromTree extracts source text nested in syntax-highlighted spans', () => {
  const highlighted = [
    { props: { children: ['nmap', { props: { children: ' -sV' } }] } },
    '\n',
    { props: { children: 192 } },
  ];
  assert.equal(textFromTree(highlighted), 'nmap -sV\n192');
});

test('normalizeImportedNotes accepts exported envelopes and repairs metadata safely', () => {
  let idCounter = 0;
  const imported = normalizeImportedNotes({ notes: [
    { id: 'same', title: '  ملاحظة  ', category: 'networks', status: 'mastered', tags: ['#Nmap', 'Nmap', 5], content: 'نص' },
    { id: 'same', title: '', category: 'unknown', status: 'unknown', tags: [], content: '```bash\nls\n```' },
  ] }, { now: () => '2026-05-01T00:00:00Z', makeId: () => `generated-${++idCounter}` });
  assert.deepEqual(imported.map(({ id, title, category, status, tags, createdAt }) => ({ id, title, category, status, tags, createdAt })), [
    { id: 'same', title: 'ملاحظة', category: 'networks', status: 'mastered', tags: ['Nmap'], createdAt: '2026-05-01T00:00:00Z' },
    { id: 'generated-1', title: 'ملاحظة بدون عنوان', category: 'projects', status: 'learning', tags: [], createdAt: '2026-05-01T00:00:00Z' },
  ]);
  assert.equal(imported[0].updatedAt, '2026-05-01T00:00:00Z');
});

test('normalizeImportedNotes rejects malformed backup payloads before replacement', () => {
  assert.throws(() => normalizeImportedNotes({ notes: [{ title: 'x', content: 42 }] }), TypeError);
  assert.throws(() => normalizeImportedNotes({ notes: 'invalid' }), TypeError);
});
