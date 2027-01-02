import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity, ArrowDownToLine, ArrowLeft, ArrowUpFromLine, Bookmark, BookOpen,
  Braces, Check, CheckCheck, ChevronDown, CircleCheck, Clock3,
  FileCode2, FileText, FolderKanban, Hash, Layers3, ListFilter,
  Network, Pencil, Plus, Search, Shield, SlidersHorizontal, Sparkles,
  Terminal, X, Zap,
} from 'lucide-react';
import { collectTags, filterVaultNotes, getSummary, inferNoteTitle, normalizeImportedNotes } from './vault.js';

const STORAGE_KEY = 'mrsnow-knowledge-vault-v1';
const RichMarkdown = lazy(() => import('./RichMarkdown.jsx'));
const CATEGORIES = [
  { id: 'cyber', label: 'أمن سيبراني', icon: Shield },
  { id: 'networks', label: 'شبكات', icon: Network },
  { id: 'programming', label: 'برمجة', icon: Braces },
  { id: 'linux', label: 'لينكس وأدوات', icon: Terminal },
  { id: 'projects', label: 'مشاريع وتجارب', icon: FolderKanban },
];
const STATUSES = [
  { id: 'mastered', label: 'متقن', icon: CircleCheck },
  { id: 'learning', label: 'قيد التعلّم', icon: Activity },
  { id: 'reference', label: 'مرجع سريع', icon: Bookmark },
];
const CATEGORY_MAP = Object.fromEntries(CATEGORIES.map((item) => [item.id, item]));
const STATUS_MAP = Object.fromEntries(STATUSES.map((item) => [item.id, item]));

const SAMPLE_NOTES = [
  {
    id: 'seed-nmap', title: 'استكشاف الشبكة باستخدام Nmap', category: 'networks', status: 'mastered',
    tags: ['Nmap', 'Networking', 'Recon'], updatedAt: '2026-12-21T10:00:00.000Z', createdAt: '2026-12-18T10:00:00.000Z',
    content: `## قبل الفحص

تأكد دائمًا من امتلاكك **تصريحًا واضحًا** قبل فحص أي شبكة. ابدأ بنطاق صغير وافهم الفرق بين اكتشاف المضيفين وفحص المنافذ.

\`\`\`bash
# اكتشاف الأجهزة النشطة ضمن شبكة محلية مصرح بها
nmap -sn 192.168.1.0/24

# فحص المنافذ الشائعة مع معرفة إصدارات الخدمات
nmap -sV --top-ports 100 192.168.1.10
\`\`\`

### ملاحظات سريعة

- استخدم \`-oN scan.txt\` لحفظ التقرير بصيغة مقروءة.
- الفحص العدواني قد يسبب تنبيهات أو يؤثر في الأنظمة الحساسة.
- اكتب النطاق والوقت والهدف قبل كل تجربة.`,
  },
  {
    id: 'seed-nginx', title: 'إعداد Nginx كـ Reverse Proxy', category: 'linux', status: 'learning',
    tags: ['Linux', 'Nginx', 'DevOps'], updatedAt: '2026-12-19T09:30:00.000Z', createdAt: '2026-12-15T09:30:00.000Z',
    content: `## الفكرة

يستقبل Nginx طلبات الويب ثم يمررها إلى التطبيق الداخلي، مع إمكانية إنهاء TLS وإضافة رؤوس مناسبة.

\`\`\`nginx
server {
    listen 80;
    server_name notes.example.com;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
\`\`\`

تحقق من الملف بـ \`nginx -t\` ثم أعد التحميل بـ \`sudo systemctl reload nginx\`. لا تنسَ ضبط الشهادات والجدار الناري قبل النشر الفعلي.`,
  },
  {
    id: 'seed-linux', title: 'اختصارات عملية لأوامر Linux', category: 'linux', status: 'reference',
    tags: ['Linux', 'Shell', 'CLI'], updatedAt: '2026-12-16T14:15:00.000Z', createdAt: '2026-12-12T14:15:00.000Z',
    content: `## أوامر أرجع لها كثيرًا

\`\`\`bash
# اعرف المجلد الحالي وحجمه
pwd
du -sh .

# ابحث عن ملف بالاسم داخل المسار الحالي
find . -type f -iname "*.log"

# اعرض آخر الأسطر وتابع التغييرات مباشرة
tail -n 50 -f /var/log/syslog

# افحص العمليات التي تستمع على المنافذ
ss -tulpn
\`\`\`

> تذكّر: افهم الأمر قبل إضافة \`sudo\`، وجرّبه على ملفات غير مهمة أولًا.`,
  },
  {
    id: 'seed-owasp', title: 'مقدمة في OWASP Top 10', category: 'cyber', status: 'learning',
    tags: ['OWASP', 'Security', 'Web'], updatedAt: '2026-12-14T08:45:00.000Z', createdAt: '2026-12-10T08:45:00.000Z',
    content: `## لماذا أراجعها؟

قائمة **OWASP Top 10** نقطة بداية لفهم أبرز فئات مخاطر تطبيقات الويب، وليست قائمة تحقق كاملة ولا بديلًا عن نمذجة التهديدات.

### مسار دراستي

1. أفهم التحكم في الوصول ومبدأ أقل صلاحية.
2. أراجع التحقق من المدخلات والاستعلامات الآمنة.
3. أتعلّم إدارة الجلسات والأسرار وتسجيل الأحداث.
4. أختبر في مختبر محلي أو بيئة لدي تصريح عليها فقط.

\`\`\`java
// مثال: استخدام PreparedStatement بدل دمج مدخل المستخدم في SQL
String sql = "SELECT id FROM users WHERE email = ?";
PreparedStatement statement = connection.prepareStatement(sql);
statement.setString(1, email);
\`\`\`

### سؤال للمراجعة

ما الفرق بين **المصادقة** (من أنت؟) و**التفويض** (ما الذي يسمح لك فعله)؟`,
  },
];

function makeId() {
  return globalThis.crypto?.randomUUID?.() ?? `note-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function initialNotes() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return SAMPLE_NOTES;
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed : SAMPLE_NOTES;
  } catch {
    return SAMPLE_NOTES;
  }
}

function displayDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'تاريخ غير محدد';
  return new Intl.DateTimeFormat('ar', { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
}

function MarkdownBody({ children }) {
  return <Suspense fallback={<p className="markdown-loading">جارٍ تجهيز المحتوى…</p>}><RichMarkdown>{children}</RichMarkdown></Suspense>;
}

function StatusBadge({ status }) {
  const meta = STATUS_MAP[status] || STATUS_MAP.learning;
  const Icon = meta.icon;
  return <span className={`status-badge status-${meta.id}`}><Icon size={13} strokeWidth={2.2} /><span>{meta.label}</span></span>;
}

function NoteCard({ note, onOpen, onEdit, onTag }) {
  const category = CATEGORY_MAP[note.category] || { label: 'بدون تصنيف', icon: FileText };
  const CategoryIcon = category.icon;
  return (
    <article
      className="note-card"
      role="button"
      tabIndex={0}
      onClick={() => onOpen(note)}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onOpen(note); }
      }}
      aria-label={`فتح الملاحظة: ${note.title}`}
    >
      <div className="card-topline">
        <span className="category-label"><CategoryIcon size={14} />{category.label}</span>
        <button className="icon-button card-edit" type="button" onClick={(event) => { event.stopPropagation(); onEdit(note); }} aria-label="تعديل الملاحظة">
          <Pencil size={15} />
        </button>
      </div>
      <h3>{note.title}</h3>
      <p className="note-summary">{getSummary(note.content) || 'لا يوجد ملخص بعد. افتح الملاحظة لإضافة التفاصيل.'}</p>
      <div className="card-tags" aria-label="الوسوم">
        {(note.tags || []).slice(0, 3).map((tag) => (
          <button key={tag} type="button" className="tag-chip" onClick={(event) => { event.stopPropagation(); onTag(tag); }}>#{tag}</button>
        ))}
        {(note.tags || []).length > 3 && <span className="more-tags">+{note.tags.length - 3}</span>}
      </div>
      <div className="card-footer">
        <StatusBadge status={note.status} />
        <span className="updated-date"><Clock3 size={13} />{displayDate(note.updatedAt)}</span>
      </div>
    </article>
  );
}

function NoteEditor({ note, onClose, onSave }) {
  const [form, setForm] = useState(() => note
    ? { ...note, tagsText: (note.tags || []).join(', ') }
    : { id: makeId(), title: '', category: 'cyber', status: 'learning', tags: [], tagsText: '', content: '', createdAt: new Date().toISOString() });
  const [tab, setTab] = useState('write');
  const titleRef = useRef(null);
  const contentRef = useRef(null);

  useEffect(() => { (note ? titleRef : contentRef).current?.focus(); }, []);

  function update(field, value) { setForm((current) => ({ ...current, [field]: value })); }
  function submit(event) {
    event.preventDefault();
    const typedTitle = form.title.trim();
    const content = form.content.trim();
    if (!typedTitle && !content) { contentRef.current?.focus(); return; }
    const title = typedTitle || inferNoteTitle(content);
    const tags = [...new Set(form.tagsText.split(/[،,\n]+/).map((tag) => tag.trim().replace(/^#/, '')).filter(Boolean))];
    onSave({
      id: form.id, title, category: form.category, status: form.status, tags,
      content: form.content, createdAt: form.createdAt || new Date().toISOString(), updatedAt: new Date().toISOString(),
    });
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="dialog editor-dialog" role="dialog" aria-modal="true" aria-labelledby="editor-title">
        <header className="dialog-header">
          <div><span className="eyebrow">{note ? 'تحديث سجلّك' : 'أضف إلى خزانتك'}</span><h2 id="editor-title">{note ? 'تعديل الملاحظة' : 'ملاحظة جديدة'}</h2></div>
          <button className="icon-button close-button" onClick={onClose} type="button" aria-label="إغلاق"><X size={19} /></button>
        </header>
        <form onSubmit={submit}>
          <div className="editor-meta">
            <label className="field title-field"><span>العنوان <small>اختياري — يُستخرج من أول سطر إذا تركته فارغًا</small></span><input ref={titleRef} value={form.title} onChange={(event) => update('title', event.target.value)} placeholder="مثال: أساسيات فحص الشبكات" maxLength={100} /></label>
            <label className="field"><span>التصنيف</span><span className="select-wrap"><select value={form.category} onChange={(event) => update('category', event.target.value)}>{CATEGORIES.map((category) => <option key={category.id} value={category.id}>{category.label}</option>)}</select><ChevronDown size={15} /></span></label>
            <label className="field"><span>الحالة</span><span className="select-wrap"><select value={form.status} onChange={(event) => update('status', event.target.value)}>{STATUSES.map((status) => <option key={status.id} value={status.id}>{status.label}</option>)}</select><ChevronDown size={15} /></span></label>
            <label className="field tags-field"><span>الوسوم <small>افصل بينها بفاصلة</small></span><div className="input-with-icon"><Hash size={15} /><input value={form.tagsText} onChange={(event) => update('tagsText', event.target.value)} placeholder="Linux, Nmap, Networking" /></div></label>
          </div>
          <div className="editor-content-label"><span>المحتوى <small>اكتب أو الصق نصًا عاديًا أو Markdown</small></span><span className="editor-shortcut">Ctrl + Enter للحفظ</span></div>
          <div className="editor-tabs" role="tablist" aria-label="وضع التحرير">
            <button className={tab === 'write' ? 'active' : ''} type="button" onClick={() => setTab('write')}><Pencil size={14} />كتابة</button>
            <button className={tab === 'preview' ? 'active' : ''} type="button" onClick={() => setTab('preview')}><BookOpen size={14} />معاينة</button>
          </div>
          {tab === 'write'
            ? <textarea ref={contentRef} className="markdown-input" value={form.content} onChange={(event) => update('content', event.target.value)} placeholder={'الصق هنا النص الذي تريد الاحتفاظ به...\n\n## ويمكنك استخدام Markdown عند الحاجة\n\n```bash\nls -la\n```'} spellCheck="false" dir="auto" />
            : <div className="markdown-preview editor-preview"><MarkdownBody>{form.content || 'ستظهر المعاينة هنا بمجرد كتابة المحتوى.'}</MarkdownBody></div>}
          <footer className="dialog-actions">
            <button className="button button-quiet" type="button" onClick={onClose}>إلغاء</button>
            <button className="button button-primary" type="submit"><Check size={16} />حفظ الملاحظة</button>
          </footer>
        </form>
      </section>
    </div>
  );
}

function NoteReader({ note, onClose, onEdit }) {
  const category = CATEGORY_MAP[note.category] || { label: 'بدون تصنيف', icon: FileText };
  const CategoryIcon = category.icon;
  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <article className="dialog reader-dialog" role="dialog" aria-modal="true" aria-labelledby="reader-title">
        <header className="reader-toolbar">
          <button className="back-link" onClick={onClose} type="button"><ArrowLeft size={16} />العودة للمكتبة</button>
          <button className="button button-secondary small-button" onClick={() => onEdit(note)} type="button"><Pencil size={14} />تعديل</button>
        </header>
        <div className="reader-content">
          <div className="reader-meta"><span className="category-label"><CategoryIcon size={14} />{category.label}</span><span className="reader-dot">·</span><span>{displayDate(note.updatedAt)}</span><StatusBadge status={note.status} /></div>
          <h1 id="reader-title">{note.title}</h1>
          <div className="reader-tags">{(note.tags || []).map((tag) => <span className="tag-chip static-tag" key={tag}>#{tag}</span>)}</div>
          <div className="reader-divider" />
          <MarkdownBody>{note.content || 'لا يوجد محتوى لهذه الملاحظة بعد.'}</MarkdownBody>
          <div className="reader-endmark"><span /><Sparkles size={15} /><span /></div>
        </div>
      </article>
    </div>
  );
}

function EmptyState({ hasFilters, onClear, onAdd }) {
  return (
    <div className="empty-state">
      <div className="empty-glyph"><FileCode2 size={25} /></div>
      <h3>{hasFilters ? 'ما لقينا نتيجة هنا' : 'خزانتك تبدأ من هنا'}</h3>
      <p>{hasFilters ? 'جرّب كلمة بحث ثانية أو امسح عوامل التصفية.' : 'أضف أول ملاحظة، وخلي كل فكرة مفيدة قريبة منك.'}</p>
      {hasFilters ? <button className="button button-secondary" onClick={onClear} type="button">مسح عوامل التصفية</button> : <button className="button button-primary" onClick={onAdd} type="button"><Plus size={16} />أضف ملاحظتك الأولى</button>}
    </div>
  );
}

export default function App() {
  const [notes, setNotes] = useState(initialNotes);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [tagFilter, setTagFilter] = useState('');
  const [query, setQuery] = useState('');
  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState('');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [showAllTags, setShowAllTags] = useState(false);
  const searchRef = useRef(null);
  const importRef = useRef(null);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(notes)); }
    catch { setToast('تعذر الحفظ في هذا المتصفح.'); }
  }, [notes]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(''), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    function handleKeys(event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault(); searchRef.current?.focus(); searchRef.current?.select();
      }
      if (event.key === 'Escape') setModal(null);
      if ((event.ctrlKey || event.metaKey) && event.key === 'Enter' && modal?.type === 'editor') {
        document.querySelector('.editor-dialog form')?.requestSubmit();
      }
    }
    window.addEventListener('keydown', handleKeys);
    return () => window.removeEventListener('keydown', handleKeys);
  }, [modal]);

  const allTags = useMemo(() => collectTags(notes), [notes]);
  const stats = useMemo(() => ({
    total: notes.length,
    mastered: notes.filter((note) => note.status === 'mastered').length,
    learning: notes.filter((note) => note.status === 'learning').length,
    tags: allTags.length,
  }), [notes, allTags]);

  const filteredNotes = useMemo(() => filterVaultNotes(notes, {
    category: categoryFilter,
    status: statusFilter,
    tag: tagFilter,
    query,
    categoryLabels: Object.fromEntries(CATEGORIES.map((category) => [category.id, category.label])),
  }), [notes, categoryFilter, statusFilter, tagFilter, query]);

  function saveNote(saved) {
    setNotes((current) => current.some((item) => item.id === saved.id)
      ? current.map((item) => item.id === saved.id ? saved : item)
      : [saved, ...current]);
    setModal(null);
    setToast('تم حفظ الملاحظة بنجاح.');
  }

  function editNote(note) { setModal({ type: 'editor', note }); }
  function clearFilters() { setCategoryFilter('all'); setStatusFilter('all'); setTagFilter(''); setQuery(''); }

  function exportNotes() {
    const blob = new Blob([JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), notes }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `mrsnow-vault-${new Date().toISOString().slice(0, 10)}.json`;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setToast('تم تنزيل نسخة JSON من ملاحظاتك.');
  }

  async function importNotes(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const normalized = normalizeImportedNotes(parsed);
      if (!window.confirm(`سيتم استبدال الملاحظات الحالية وعددها ${notes.length} بـ ${normalized.length} ملاحظة من الملف. هل تريد المتابعة؟`)) return;
      setNotes(normalized);
      clearFilters();
      setToast(`تم استيراد ${normalized.length} ملاحظة.`);
    } catch {
      setToast('تعذر قراءة الملف. تأكد أنه نسخة JSON صالحة.');
    }
  }

  const selectedLabel = categoryFilter === 'all' ? 'كل الملاحظات' : CATEGORY_MAP[categoryFilter]?.label;
  const hasFilters = Boolean(query || categoryFilter !== 'all' || statusFilter !== 'all' || tagFilter);

  return (
    <div className="app-shell" dir="rtl">
      <header className="topbar">
        <a className="brand" href="#home" aria-label="Mr.snow، الرئيسية" onClick={clearFilters}>
          <span className="brand-mark"><span className="brand-prompt">&gt;_</span><span className="brand-crystal">✣</span></span>
          <span className="brand-word">Mr.<b>snow</b><small>KNOWLEDGE VAULT</small></span>
        </a>
        <div className="topbar-tools">
          <label className="search-box" aria-label="بحث في الملاحظات">
            <Search size={17} />
            <input ref={searchRef} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="ابحث في خزانتك..." />
            {query ? <button className="search-clear" type="button" onClick={() => { setQuery(''); searchRef.current?.focus(); }} aria-label="مسح البحث"><X size={15} /></button> : <kbd>Ctrl K</kbd>}
          </label>
          <div className="topbar-actions">
            <button className="button button-secondary backup-button" type="button" onClick={exportNotes} title="تصدير JSON" aria-label="تصدير JSON"><ArrowDownToLine size={16} /><span>تصدير</span></button>
            <button className="button button-secondary backup-button" type="button" onClick={() => importRef.current?.click()} title="استيراد JSON" aria-label="استيراد JSON"><ArrowUpFromLine size={16} /><span>استيراد</span></button>
            <input ref={importRef} className="visually-hidden" type="file" accept=".json,application/json" onChange={importNotes} />
            <button className="button button-primary add-button" type="button" title="اكتب أو الصق نصًا جديدًا" aria-label="إضافة نص أو ملاحظة" onClick={() => setModal({ type: 'editor', note: null })}><Plus size={17} /><span>أضف نصًا</span></button>
          </div>
        </div>
      </header>

      <div className="workspace">
        <aside className={`sidebar ${mobileFiltersOpen ? 'sidebar-open' : ''}`}>
          <div className="sidebar-heading"><span>مساحة التعلّم</span><button className="icon-button sidebar-close" onClick={() => setMobileFiltersOpen(false)} type="button" aria-label="إغلاق القائمة"><X size={17} /></button></div>
          <nav className="nav-section" aria-label="تصنيفات المواضيع">
            <span className="section-kicker">المكتبة</span>
            <button className={`nav-item ${categoryFilter === 'all' ? 'selected' : ''}`} onClick={() => { setCategoryFilter('all'); setMobileFiltersOpen(false); }} type="button">
              <Layers3 size={16} /><span>الكل</span><span className="nav-count">{notes.length}</span>
            </button>
            {CATEGORIES.map((category) => {
              const Icon = category.icon;
              const count = notes.filter((note) => note.category === category.id).length;
              return <button key={category.id} className={`nav-item ${categoryFilter === category.id ? 'selected' : ''}`} onClick={() => { setCategoryFilter(category.id); setMobileFiltersOpen(false); }} type="button"><Icon size={16} /><span>{category.label}</span><span className="nav-count">{count}</span></button>;
            })}
          </nav>
          <div className="sidebar-rule" />
          <section className="nav-section" aria-label="الحالة">
            <span className="section-kicker">حالة التعلّم</span>
            {STATUSES.map((status) => {
              const Icon = status.icon;
              return <button key={status.id} className={`nav-item status-nav ${statusFilter === status.id ? 'selected' : ''}`} onClick={() => setStatusFilter((current) => current === status.id ? 'all' : status.id)} type="button"><span className={`status-dot dot-${status.id}`} /><span>{status.label}</span><span className="nav-count">{notes.filter((note) => note.status === status.id).length}</span><Icon className="status-nav-icon" size={13} /></button>;
            })}
          </section>
          <div className="sidebar-rule" />
          <section className="nav-section tags-nav" aria-label="الوسوم">
            <div className="section-kicker-row"><span className="section-kicker">وسومك</span><Hash size={13} /></div>
            {allTags.length ? (showAllTags ? allTags : allTags.slice(0, 8)).map((tag) => <button key={tag} className={`tag-nav-item ${tagFilter === tag ? 'tag-selected' : ''}`} onClick={() => setTagFilter((current) => current === tag ? '' : tag)} type="button"><span>#{tag}</span><span className="tag-qty">{notes.filter((note) => (note.tags || []).includes(tag)).length}</span></button>) : <p className="no-tags">ستظهر الوسوم هنا</p>}
            {allTags.length > 8 && <button className="show-tags" type="button" onClick={() => setShowAllTags((current) => !current)}>{showAllTags ? '− إخفاء الوسوم' : `+ ${allTags.length - 8} وسوم أخرى`}</button>}
          </section>
          <div className="sidebar-spacer" />
          <div className="storage-card"><span className="storage-icon"><Zap size={15} /></span><div><b>مساحتك، محليًا</b><p>كل ملاحظة محفوظة في هذا المتصفح.</p></div><span className="storage-led" /></div>
          <div className="sidebar-foot"><span className="terminal-glyph">~/knowledge</span><span>v1.0.0</span></div>
        </aside>

        <main id="home" className="main-content">
          <div className="welcome-row">
            <div className="welcome-copy"><span className="welcome-overline"><span className="live-dot" />سجلّك الشخصي — Mr.snow</span><h1>واصل التعلّم، <span>أثرك يتراكم.</span></h1><p>كل فكرة فهمتها اليوم، تستحق مكانًا ترجع له بكرة.</p></div>
            <div className="welcome-decoration" aria-hidden="true"><span className="deco-orbit orbit-one" /><span className="deco-orbit orbit-two" /><span className="deco-core">✣</span><span className="deco-spark spark-one">+</span><span className="deco-spark spark-two">·</span></div>
          </div>

          <section className="stats-grid" aria-label="ملخص المكتبة">
            <div className="stat-card stat-total"><span className="stat-icon"><FileText size={17} /></span><div className="stat-copy"><span>إجمالي الملاحظات</span><b>{stats.total}</b></div><span className="stat-trend">سجلّ</span></div>
            <div className="stat-card"><span className="stat-icon green-icon"><CheckCheck size={17} /></span><div className="stat-copy"><span>مواضيع متقنة</span><b>{stats.mastered}</b></div><span className="stat-trend trend-green">مكتمل</span></div>
            <div className="stat-card"><span className="stat-icon amber-icon"><Activity size={17} /></span><div className="stat-copy"><span>قيد التعلّم</span><b>{stats.learning}</b></div><span className="stat-trend trend-amber">تقدّم</span></div>
            <div className="stat-card"><span className="stat-icon violet-icon"><Hash size={17} /></span><div className="stat-copy"><span>وسوم مختلفة</span><b>{stats.tags}</b></div><span className="stat-trend trend-violet">منظّمة</span></div>
          </section>

          <section className="notes-section">
            <div className="notes-heading">
              <div><div className="notes-titleline"><h2>{selectedLabel}</h2>{hasFilters && <button className="clear-inline" type="button" onClick={clearFilters}><X size={13} />مسح التصفية</button>}</div><p>{query ? `نتائج البحث عن «${query}»` : 'أفكارك وملاحظاتك في مكان واحد.'}</p></div>
              <div className="notes-tools"><span className="result-count"><span />{filteredNotes.length} {filteredNotes.length === 1 ? 'ملاحظة' : 'ملاحظات'}</span><button className="filter-mobile button button-secondary" onClick={() => setMobileFiltersOpen(true)} type="button"><SlidersHorizontal size={15} />تصفية</button><button className="sort-label" type="button" title="مرتبة من الأحدث إلى الأقدم"><ListFilter size={15} /><span>الأحدث أولًا</span><ChevronDown size={13} /></button></div>
            </div>
            {tagFilter && <div className="active-filter"><span>الوسم المحدد</span><button type="button" onClick={() => setTagFilter('')}>#{tagFilter}<X size={13} /></button></div>}
            {filteredNotes.length ? <div className="notes-grid">{filteredNotes.map((note) => <NoteCard key={note.id} note={note} onOpen={(item) => setModal({ type: 'reader', note: item })} onEdit={editNote} onTag={setTagFilter} />)}</div>
              : <EmptyState hasFilters={hasFilters} onClear={clearFilters} onAdd={() => setModal({ type: 'editor', note: null })} />}
          </section>
          <footer className="main-footer"><span><span className="footer-snow">✣</span> مُرتّب بهدوء، محفوظ عندك.</span><span className="footer-path">$ echo "keep learning" <span>↵</span></span></footer>
        </main>
      </div>

      {mobileFiltersOpen && <button className="mobile-scrim" aria-label="إغلاق القائمة" type="button" onClick={() => setMobileFiltersOpen(false)} />}
      {modal?.type === 'editor' && <NoteEditor key={modal.note?.id || 'new-note'} note={modal.note} onClose={() => setModal(null)} onSave={saveNote} />}
      {modal?.type === 'reader' && <NoteReader note={modal.note} onClose={() => setModal(null)} onEdit={(note) => editNote(note)} />}
      {toast && <div className="toast" role="status"><Check size={16} />{toast}</div>}
    </div>
  );
}
