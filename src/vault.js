const VALID_CATEGORIES = new Set(['cyber', 'networks', 'programming', 'linux', 'projects']);
const VALID_STATUSES = new Set(['mastered', 'learning', 'reference']);

export function textFromTree(node) {
  if (node === null || node === undefined || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(textFromTree).join('');
  if (typeof node === 'object') return textFromTree(node.props?.children ?? node.children);
  return '';
}

export function collectTags(notes) {
  return [...new Set(notes.flatMap((note) => Array.isArray(note.tags) ? note.tags : []))]
    .sort((left, right) => left.localeCompare(right, 'ar'));
}

export function getSummary(markdown = '') {
  const text = String(markdown)
    .replace(/```[\s\S]*?```/g, ' مقطع برمجي ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_~|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return text.length > 126 ? `${text.slice(0, 126).trim()}…` : text;
}

export function inferNoteTitle(content = '') {
  const firstLine = String(content).split(/\r?\n/).map((line) => line.trim())
    .find((line) => line && !line.startsWith('```') && !/^---+$/.test(line));
  if (!firstLine) return 'مقتطف برمجي';
  const title = firstLine
    .replace(/^#{1,6}\s*/, '')
    .replace(/^>\s*/, '')
    .replace(/^[-*+]\s+/, '')
    .replace(/^\d+[.)]\s+/, '')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/[*_~]/g, '')
    .trim();
  return title.slice(0, 100) || 'مقتطف جديد';
}

export function filterVaultNotes(notes, { category = 'all', status = 'all', tag = '', query = '', categoryLabels = {} } = {}) {
  const term = query.trim().toLocaleLowerCase('ar');
  return notes
    .filter((note) => category === 'all' || note.category === category)
    .filter((note) => status === 'all' || note.status === status)
    .filter((note) => !tag || (note.tags || []).includes(tag))
    .filter((note) => !term || [note.title, note.content, ...(note.tags || []), categoryLabels[note.category] || '']
      .join(' ').toLocaleLowerCase('ar').includes(term))
    .sort((left, right) => new Date(right.updatedAt || 0) - new Date(left.updatedAt || 0));
}

export function normalizeImportedNotes(payload, { now = () => new Date().toISOString(), makeId = () => `note-${Date.now()}-${Math.random().toString(16).slice(2)}` } = {}) {
  const incoming = Array.isArray(payload) ? payload : payload?.notes;
  if (!Array.isArray(incoming) || incoming.some((note) => !note || typeof note.title !== 'string' || typeof note.content !== 'string')) {
    throw new TypeError('ملف النسخة الاحتياطية غير صالح.');
  }

  const usedIds = new Set();
  return incoming.map((note) => {
    const id = typeof note.id === 'string' && note.id && !usedIds.has(note.id) ? note.id : makeId();
    usedIds.add(id);
    const timestamp = now();
    return {
      id,
      title: note.title.trim() || 'ملاحظة بدون عنوان',
      category: VALID_CATEGORIES.has(note.category) ? note.category : 'projects',
      status: VALID_STATUSES.has(note.status) ? note.status : 'learning',
      tags: Array.isArray(note.tags) ? [...new Set(note.tags.filter((tag) => typeof tag === 'string').map((tag) => tag.trim().replace(/^#/, '')).filter(Boolean))] : [],
      content: note.content,
      createdAt: typeof note.createdAt === 'string' ? note.createdAt : timestamp,
      updatedAt: typeof note.updatedAt === 'string' ? note.updatedAt : timestamp,
    };
  });
}
