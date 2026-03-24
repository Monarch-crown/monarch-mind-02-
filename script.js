const STORAGE_KEY = 'monarch-mind-notes-v2';
const STOP_WORDS = new Set(['the','and','for','with','that','this','into','from','have','will','your','about','there','their','which','when','what','where','while','then','than','them','they','does','each','only','just','more','most','been','being','over','under','also','once','note','notes','make','makes','through','should','could','would','after','before','because','between','every','some','such','keep','keeps','stays','stay']);
const GRAPH_POSITIONS = [{x:12,y:16},{x:42,y:10},{x:72,y:24},{x:22,y:66},{x:58,y:70},{x:82,y:54},{x:38,y:44}];
const CATEGORY_RULES = [
  { name: 'Physics', keywords: ['quantum', 'wave', 'electromagnetism', 'particle', 'equation', 'energy', 'field'] },
  { name: 'Formulas', keywords: ['formula', 'equation', 'derive', 'derivation', 'solve', 'boundary', 'curvature'] },
  { name: 'Essays', keywords: ['essay', 'thesis', 'paragraph', 'argument', 'evidence', 'conclusion'] },
  { name: 'Revision', keywords: ['revision', 'flashcard', 'recall', 'quiz', 'exam', 'review', 'q:', 'a:'] },
  { name: 'Planning', keywords: ['plan', 'priority', 'time block', 'countdown', 'schedule', 'marks'] }
];
const CATEGORY_DETAILS = {
  Physics: 'Concept maps, derivations, and worked examples.',
  Formulas: 'High-signal equations grouped by meaning.',
  Essays: 'Drafts, outlines, and argument structures.',
  Revision: 'Flashcards, active recall, and weak-topic loops.',
  Planning: 'Crash plans, priorities, and study triage.',
  Connected: 'Notes linked through shared ideas and references.',
  General: 'Loose thoughts waiting to become sharper.'
};
const aiActions = [
  { title: 'Summarize', detail: 'Condense the note into the clearest essential ideas.' },
  { title: 'Explain', detail: 'Turn the dense section into a simpler walkthrough.' },
  { title: 'Flashcards', detail: 'Create short revision prompts from what matters most.' },
  { title: 'Clean up', detail: 'Fix structure, grammar, and duplicated thoughts.' }
];
const seedNotes = [
  {
    id: 'n1',
    title: 'Quantum Motion',
    updated: 'Edited 12 min ago',
    body: 'Quantum motion is easiest to hold when we move from intuition to equation. Start with the particle as a wave packet, then track how the packet spreads over time.\n\nThe best companion note is [[Wave Equation]] because it turns the movement into something visible and solvable.\n\nBefore an exam, connect this to [[Exam Plan]] so the theory turns into a study order.'
  },
  {
    id: 'n2',
    title: 'Wave Equation',
    updated: 'Edited 48 min ago',
    body: 'The wave equation connects curvature with acceleration. If the curve bends sharply, the system responds more strongly.\n\nBreak it down into shape, rate, and boundary conditions.\n\nUse [[Quantum Motion]] for intuition and [[Flashcards for EM]] for retrieval practice after the derivation.\n\nQ: What should I remember first?\nA: Curvature tells you how strongly the system will change.'
  },
  {
    id: 'n3',
    title: 'Flashcards for EM',
    updated: 'Yesterday',
    body: 'Flashcards should stay short, concrete, and slightly difficult. Pair each card with one exact recall task and one trap to avoid.\n\nUse this after [[Wave Equation]] so the concept becomes retrievable under pressure.\n\nQ: What does Gauss\'s law measure?\nA: Net electric flux proportional to enclosed charge.\n\nQ: Which mistake loses marks fastest?\nA: Mixing field direction with potential change.'
  },
  {
    id: 'n4',
    title: 'Essay Draft',
    updated: 'Yesterday',
    body: 'The essay lands best when the thesis appears in the opening paragraph with one sharp contrast. Every body paragraph should carry one claim, one piece of evidence, and one sentence of interpretation.\n\nUse [[Exam Plan]] to decide which paragraph deserves the final revision pass.\n\nThe conclusion should sound earned rather than dramatic.'
  },
  {
    id: 'n5',
    title: 'Exam Plan',
    updated: '2 days ago',
    body: 'A useful crash plan is strict but calm. Rank each topic by marks, confidence, and time required. Then study the highest-yield items first.\n\nTonight the plan should cover [[Wave Equation]], [[Flashcards for EM]], and [[Essay Draft]].\n\nLeave the final 30 minutes for active recall only.'
  }
];

let notes = loadNotes();
const appState = { themeMode: 'auto', activeNoteId: notes[0]?.id || '', lessonIndex: 0, studentMode: true, searchTerm: '', folderFilter: '', lessonSlides: [], onlineStatus: 'checking', lastConnectionCheck: null };
const elements = {
  recentNotes: document.getElementById('recentNotes'), smartFolders: document.getElementById('smartFolders'), flashcards: document.getElementById('flashcards'), progressBar: document.getElementById('progressBar'), progressLabel: document.getElementById('progressLabel'), noteTitle: document.getElementById('noteTitle'), noteBody: document.getElementById('noteBody'), searchInput: document.getElementById('searchInput'), aiSheet: document.getElementById('aiSheet'), aiStatus: document.getElementById('aiStatus'), aiActions: document.getElementById('aiActions'), themeModeButton: document.getElementById('themeModeButton'), themePreferenceButton: document.getElementById('themePreferenceButton'), offlineToggle: document.getElementById('offlineToggle'), editorStatus: document.getElementById('editorStatus'), lessonModal: document.getElementById('lessonModal'), lessonSlide: document.getElementById('lessonSlide'), lessonTitle: document.getElementById('lessonTitle'), panicModal: document.getElementById('panicModal'), panicPlan: document.getElementById('panicPlan'), countdownLabel: document.getElementById('countdownLabel'), examTimeInput: document.getElementById('examTimeInput'), panicTopicsInput: document.getElementById('panicTopicsInput'), toastStack: document.getElementById('toastStack'), settingsPanel: document.getElementById('settingsPanel'), apiKeyField: document.getElementById('apiKeyField'), byokToggle: document.getElementById('byokToggle'), studentModeToggle: document.getElementById('studentModeToggle'), syncStatus: document.getElementById('syncStatus'), graphSurface: document.getElementById('graphSurface'), linkedNotes: document.getElementById('linkedNotes'), lessonOutline: document.getElementById('lessonOutline')
};

function loadNotes() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return seedNotes.map((note) => ({ ...note }));
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) && parsed.length ? parsed : seedNotes.map((note) => ({ ...note }));
  } catch (error) {
    return seedNotes.map((note) => ({ ...note }));
  }
}

function saveNotes() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(notes)); } catch (error) { console.warn('Local save skipped:', error); }
}

function detectAutoTheme() { const hour = new Date().getHours(); return hour >= 7 && hour < 19 ? 'light' : 'dark'; }
function capitalize(value) { return value.charAt(0).toUpperCase() + value.slice(1); }
function normalizeTitle(value) { return (value || '').trim().toLowerCase(); }
function stripWikiLinks(text) { return (text || '').replace(/\[\[([^\]]+)\]\]/g, '$1'); }
function shorten(text, maxLength = 110) { return text.length <= maxLength ? text : `${text.slice(0, maxLength - 1).trim()}...`; }
function getPreview(text) { const clean = stripWikiLinks(text).replace(/Q:\s*/g, '').replace(/A:\s*/g, ''); return shorten(clean.replace(/\s+/g, ' ').trim(), 96); }
function getSentences(text) { return stripWikiLinks(text).split(/\n+|(?<=[.!?])\s+/).map((sentence) => sentence.trim()).filter((sentence) => sentence.length > 20); }
function getParagraphs(text) { return stripWikiLinks(text).split(/\n+/).map((paragraph) => paragraph.trim()).filter(Boolean); }
function extractWikiLinks(text) { return [...new Set([...(text || '').matchAll(/\[\[([^\]]+)\]\]/g)].map((match) => match[1].trim()))]; }
function getNoteById(noteId) { return notes.find((note) => note.id === noteId); }
function getNoteByTitle(title) { return notes.find((note) => normalizeTitle(note.title) === normalizeTitle(title)); }
function getActiveNote() { return getNoteById(appState.activeNoteId); }

function extractKeywords(text) {
  const words = stripWikiLinks(text).toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter((word) => word.length >= 4 && !STOP_WORDS.has(word));
  const counts = new Map();
  words.forEach((word) => counts.set(word, (counts.get(word) || 0) + 1));
  return [...counts.entries()].sort((left, right) => right[1] - left[1]).slice(0, 5).map(([word]) => word);
}

function inferCategories(note) {
  const haystack = `${note.title} ${note.body}`.toLowerCase();
  const found = CATEGORY_RULES.filter((rule) => rule.keywords.some((keyword) => haystack.includes(keyword))).map((rule) => rule.name);
  if (extractWikiLinks(note.body).length) found.push('Connected');
  return [...new Set(found.length ? found : ['General'])];
}

function getResolvedLinks(note) {
  return extractWikiLinks(note.body).map((title) => getNoteByTitle(title)).filter(Boolean);
}

function getBacklinks(noteId) {
  const current = getNoteById(noteId);
  if (!current) return [];
  return notes.filter((note) => note.id !== noteId && extractWikiLinks(note.body).some((title) => normalizeTitle(title) === normalizeTitle(current.title)));
}

function getConnectionMap() {
  const outgoing = new Map();
  const incoming = new Map();
  notes.forEach((note) => { outgoing.set(note.id, getResolvedLinks(note).map((linked) => linked.id)); incoming.set(note.id, []); });
  outgoing.forEach((targets, sourceId) => targets.forEach((targetId) => incoming.set(targetId, [...(incoming.get(targetId) || []), sourceId])));
  return { outgoing, incoming };
}

function applyTheme() {
  const theme = appState.themeMode === 'auto' ? detectAutoTheme() : appState.themeMode;
  document.body.dataset.theme = theme;
  elements.themeModeButton.textContent = `Theme: ${capitalize(appState.themeMode)}`;
  elements.themePreferenceButton.textContent = capitalize(appState.themeMode);
}

function buildSmartFolders() {
  const folders = new Map();
  notes.forEach((note) => {
    inferCategories(note).forEach((category) => {
      if (!folders.has(category)) {
        folders.set(category, { name: category, count: 0, noteIds: [], detail: CATEGORY_DETAILS[category] || 'Automatically grouped from note content.' });
      }
      const folder = folders.get(category);
      folder.count += 1;
      folder.noteIds.push(note.id);
    });
  });
  return [...folders.values()].sort((left, right) => right.count - left.count);
}

function renderNotes() {
  const term = appState.searchTerm.trim().toLowerCase();
  const visibleNotes = notes.filter((note) => {
    const matchesSearch = !term || `${note.title} ${note.body}`.toLowerCase().includes(term);
    const matchesFolder = !appState.folderFilter || inferCategories(note).includes(appState.folderFilter);
    return matchesSearch && matchesFolder;
  });
  elements.recentNotes.innerHTML = '';
  if (!visibleNotes.length) {
    elements.recentNotes.innerHTML = '<article class="note-card"><div><p class="eyebrow">No matches</p><h4>Nothing feels lost</h4></div><p>Try a broader term or clear the current smart folder. Monarch Mind keeps every idea one step away.</p><time>Search stays instant</time></article>';
    return;
  }
  visibleNotes.forEach((note) => {
    const button = document.createElement('button');
    button.className = 'note-card';
    button.type = 'button';
    button.dataset.noteId = note.id;
    const categories = inferCategories(note);
    button.innerHTML = `<div><p class="eyebrow">${categories[0]}</p><h4>${note.title || 'Untitled note'}</h4></div><p>${getPreview(note.body)}</p><time>${note.updated || 'Recently edited'}</time>`;
    button.addEventListener('click', () => openNote(note.id));
    elements.recentNotes.appendChild(button);
  });
  highlightActiveNote();
}
function renderSmartFolders() {
  const folders = buildSmartFolders();
  elements.smartFolders.innerHTML = folders.map((folder) => `<button class="folder-card ${appState.folderFilter === folder.name ? 'active' : ''}" type="button" data-folder="${folder.name}"><p class="eyebrow">${folder.count} notes</p><h4>${folder.name}</h4><p class="folder-meta">${folder.detail}</p></button>`).join('');
  elements.smartFolders.querySelectorAll('[data-folder]').forEach((button) => {
    button.addEventListener('click', () => {
      appState.folderFilter = appState.folderFilter === button.dataset.folder ? '' : button.dataset.folder;
      renderSmartFolders();
      renderNotes();
    });
  });
}

function parseExplicitFlashcards(text) {
  const cards = [];
  const regex = /Q:\s*(.+?)\nA:\s*(.+?)(?=\n\n|$)/gs;
  let match = regex.exec(text);
  while (match) {
    cards.push({ front: match[1].trim(), back: match[2].trim() });
    match = regex.exec(text);
  }
  return cards;
}

function buildFlashcards(note) {
  const explicit = parseExplicitFlashcards(note.body);
  if (explicit.length) return explicit.slice(0, 4);
  const sentences = getSentences(note.body);
  const links = getResolvedLinks(note);
  const keywords = extractKeywords(`${note.title} ${note.body}`);
  const cards = [];
  if (sentences[0]) cards.push({ front: `What is the core idea of ${note.title}?`, back: shorten(sentences[0], 120) });
  if (sentences[1]) cards.push({ front: 'What should you remember next?', back: shorten(sentences[1], 120) });
  if (links[0]) cards.push({ front: `Which note reinforces ${note.title}?`, back: `${links[0].title} connects directly to this idea.` });
  keywords.slice(0, 2).forEach((keyword) => cards.push({ front: `Why does "${keyword}" matter here?`, back: `It repeats as a high-signal concept inside ${note.title}.` }));
  return cards.slice(0, 4);
}

function renderFlashcards() {
  const activeNote = getActiveNote();
  if (!activeNote) {
    elements.flashcards.innerHTML = '';
    return;
  }
  const cards = buildFlashcards(activeNote);
  const completion = Math.min(92, 38 + cards.length * 12 + getResolvedLinks(activeNote).length * 4);
  elements.progressLabel.textContent = `${completion}%`;
  elements.progressBar.style.width = `${completion}%`;
  elements.flashcards.innerHTML = cards.map((card) => `<article class="flashcard"><p class="eyebrow">Generated flashcard</p><strong>${card.front}</strong><p class="answer">${card.back}</p></article>`).join('');
  const disabled = !appState.studentMode;
  document.querySelectorAll('.student-panel .flashcard, .student-panel .progress-card').forEach((panel) => panel.classList.toggle('dimmed', disabled));
}

function buildLessonSlides(note) {
  const paragraphs = getParagraphs(note.body);
  const sentences = getSentences(note.body);
  const keywords = extractKeywords(`${note.title} ${note.body}`);
  const links = getResolvedLinks(note);
  const categories = inferCategories(note).filter((category) => category !== 'Connected');
  return [
    {
      kicker: 'Slide 1',
      title: `${note.title || 'Untitled note'} at a glance`,
      copy: paragraphs[0] || 'Start with the clearest sentence first, then add detail only when it helps.',
      cards: [
        { title: 'Category', text: categories.join(' / ') || 'General' },
        { title: 'Key terms', text: keywords.slice(0, 3).join(', ') || 'No repeated themes yet.' },
        { title: 'Use case', text: 'Review this first when you need the note in under a minute.' }
      ]
    },
    {
      kicker: 'Slide 2',
      title: 'Step-by-step breakdown',
      copy: 'The note is broken into quick anchors so the idea becomes easier to recall under pressure.',
      cards: sentences.slice(0, 3).map((sentence, index) => ({ title: `Step ${index + 1}`, text: shorten(sentence, 110) }))
    },
    {
      kicker: 'Slide 3',
      title: 'Connections and recall',
      copy: links.length ? 'These linked notes keep the concept from staying isolated.' : 'Add a linked note or stronger keyword to deepen the lesson path.',
      cards: (links.length ? links.map((linked) => ({ title: linked.title, text: getPreview(linked.body) })) : [
        { title: 'Prompt', text: `Explain ${note.title || 'this idea'} in one sentence from memory.` },
        { title: 'Check', text: 'List the one detail you would use in an exam answer.' },
        { title: 'Next move', text: 'Create one flashcard from the hardest sentence.' }
      ]).slice(0, 3)
    }
  ];
}

function renderLessonOutline() {
  const activeNote = getActiveNote();
  if (!activeNote) {
    elements.lessonOutline.innerHTML = '';
    return;
  }
  appState.lessonSlides = buildLessonSlides(activeNote);
  elements.lessonOutline.innerHTML = appState.lessonSlides.map((slide, index) => `<button class="outline-chip" type="button" data-slide-index="${index}">${slide.title}<small>${slide.cards.length} anchors</small></button>`).join('');
  elements.lessonOutline.querySelectorAll('[data-slide-index]').forEach((button) => {
    button.addEventListener('click', () => {
      appState.lessonIndex = Number(button.dataset.slideIndex);
      renderLessonSlide();
      elements.lessonModal.classList.remove('hidden');
    });
  });
}

function renderLessonSlide() {
  const slide = appState.lessonSlides[appState.lessonIndex];
  if (!slide) return;
  elements.lessonTitle.textContent = getActiveNote()?.title || 'Visual lesson';
  elements.lessonSlide.innerHTML = `<span class="lesson-kicker">${slide.kicker}</span><h4>${slide.title}</h4><p>${slide.copy}</p><div class="lesson-grid">${slide.cards.map((card) => `<article class="mini-card"><strong>${card.title}</strong><p>${card.text}</p></article>`).join('')}</div>`;
}

function renderLinkedNotes() {
  const activeNote = getActiveNote();
  if (!activeNote) {
    elements.linkedNotes.innerHTML = '';
    return;
  }
  const outgoing = getResolvedLinks(activeNote);
  const incoming = getBacklinks(activeNote.id);
  const chips = [];
  outgoing.forEach((note) => chips.push({ note, label: 'Links to' }));
  incoming.forEach((note) => chips.push({ note, label: 'Backlink' }));
  if (!chips.length) {
    elements.linkedNotes.innerHTML = '<span class="outline-chip">No links yet<small>Use [[Note Title]] inside the editor.</small></span>';
    return;
  }
  elements.linkedNotes.innerHTML = chips.map(({ note, label }) => `<button class="link-chip ${note.id === appState.activeNoteId ? 'active' : ''}" type="button" data-note-id="${note.id}">${note.title}<small>${label}</small></button>`).join('');
  elements.linkedNotes.querySelectorAll('[data-note-id]').forEach((button) => button.addEventListener('click', () => openNote(button.dataset.noteId)));
}

function renderGraph() {
  const { outgoing, incoming } = getConnectionMap();
  const edgeKeys = new Set();
  const lines = [];
  notes.forEach((note, index) => {
    const source = GRAPH_POSITIONS[index % GRAPH_POSITIONS.length];
    const targets = outgoing.get(note.id) || [];
    targets.forEach((targetId) => {
      const targetIndex = notes.findIndex((item) => item.id === targetId);
      if (targetIndex < 0) return;
      const target = GRAPH_POSITIONS[targetIndex % GRAPH_POSITIONS.length];
      const key = [note.id, targetId].sort().join(':');
      if (edgeKeys.has(key)) return;
      edgeKeys.add(key);
      lines.push(`<line x1="${source.x}" y1="${source.y}" x2="${target.x}" y2="${target.y}"></line>`);
    });
  });
  elements.graphSurface.innerHTML = `<svg class="graph-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${lines.join('')}</svg>${notes.map((note, index) => { const pos = GRAPH_POSITIONS[index % GRAPH_POSITIONS.length]; const active = note.id === appState.activeNoteId ? 'graph-node graph-node-focus' : 'graph-node'; const count = (outgoing.get(note.id) || []).length + (incoming.get(note.id) || []).length; return `<button class="${active}" type="button" data-note-id="${note.id}" style="left: ${pos.x}%; top: ${pos.y}%">${note.title}<small>${count} link${count === 1 ? '' : 's'}</small></button>`; }).join('')}`;
  elements.graphSurface.querySelectorAll('[data-note-id]').forEach((node) => node.addEventListener('click', () => openNote(node.dataset.noteId)));
}

function highlightActiveNote() {
  elements.recentNotes.querySelectorAll('.note-card').forEach((card) => {
    const active = card.dataset.noteId === appState.activeNoteId;
    card.style.borderColor = active ? 'var(--accent)' : '';
    card.style.background = active ? 'color-mix(in srgb, var(--accent-soft) 58%, var(--surface))' : '';
  });
}

function openNote(noteId) {
  const note = getNoteById(noteId);
  if (!note) return;
  appState.activeNoteId = noteId;
  elements.noteTitle.value = note.title;
  elements.noteBody.value = note.body;
  highlightActiveNote();
  renderFlashcards();
  renderLinkedNotes();
  renderLessonOutline();
  renderGraph();
}
function updateActiveNote(partial) {
  const note = getActiveNote();
  if (!note) return;
  Object.assign(note, partial, { updated: 'Edited just now' });
  saveNotes();
  renderSmartFolders();
  renderNotes();
  openNote(note.id);
}

function cycleThemeMode() {
  const modes = ['auto', 'light', 'dark'];
  const nextIndex = (modes.indexOf(appState.themeMode) + 1) % modes.length;
  appState.themeMode = modes[nextIndex];
  applyTheme();
  showToast(`Theme set to ${capitalize(appState.themeMode)}.`);
}

function toggleAiSheet(forceOpen) {
  const shouldOpen = typeof forceOpen === 'boolean' ? forceOpen : elements.aiSheet.classList.contains('hidden');
  elements.aiSheet.classList.toggle('hidden', !shouldOpen);
}

function changeLesson(direction) {
  appState.lessonIndex = (appState.lessonIndex + direction + appState.lessonSlides.length) % appState.lessonSlides.length;
  renderLessonSlide();
}

function toggleStudentMode() {
  appState.studentMode = elements.studentModeToggle.checked;
  renderFlashcards();
  showToast(appState.studentMode ? 'Student mode on.' : 'Student mode paused.');
}

function buildCrashPlan() {
  const topics = elements.panicTopicsInput.value.split(/\n+/).map((item) => item.trim()).filter(Boolean);
  const totalMinutes = getMinutesUntilExam(elements.examTimeInput.value);
  const segments = Math.max(topics.length, 1);
  const blockMinutes = Math.max(20, Math.floor(totalMinutes / (segments + 1)));
  elements.countdownLabel.textContent = formatMinutes(totalMinutes);
  elements.panicPlan.innerHTML = topics.length ? topics.map((topic, index) => `<article class="plan-step"><p class="eyebrow">Priority ${index + 1}</p><strong>${topic}</strong><p>${blockMinutes} min focus block. Aim for one core idea, one worked example, one active recall pass.</p></article>`).join('') : '<article class="plan-step"><p class="eyebrow">Reset</p><strong>Start with one topic</strong><p>List the highest-mark topic first, then rebuild the crash plan from there.</p></article>';
}

function getMinutesUntilExam(timeValue) {
  const now = new Date();
  const [hours, minutes] = timeValue.split(':').map(Number);
  const exam = new Date(now);
  exam.setHours(hours, minutes, 0, 0);
  if (exam <= now) exam.setDate(exam.getDate() + 1);
  return Math.round((exam - now) / 60000);
}

function formatMinutes(totalMinutes) {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours}h ${minutes}m`;
}

function showToast(message) {
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  elements.toastStack.appendChild(toast);
  setTimeout(() => toast.remove(), 2600);
}

function createNewNote() {
  const note = { id: `n${Date.now()}`, title: 'Untitled note', updated: 'Created just now', body: '' };
  notes.unshift(note);
  appState.searchTerm = '';
  appState.folderFilter = '';
  elements.searchInput.value = '';
  saveNotes();
  renderSmartFolders();
  renderNotes();
  openNote(note.id);
  elements.noteTitle.select();
  showToast('Fresh note ready.');
}

function toggleSettingsPanel() {
  elements.settingsPanel.classList.toggle('hidden');
}

function refreshAiStatus() {
  const online = appState.onlineStatus === 'online';
  const checking = appState.onlineStatus === 'checking';
  elements.offlineToggle.classList.remove('online-pill', 'offline-pill', 'checking-pill');
  if (checking) {
    elements.offlineToggle.textContent = 'Checking...';
    elements.offlineToggle.classList.add('checking-pill');
    elements.aiStatus.textContent = 'Checking connection so AI actions stay trustworthy.';
    elements.editorStatus.textContent = 'Autosaving locally. Verifying network access.';
    elements.syncStatus.textContent = 'Testing whether cloud and AI are reachable right now.';
  } else if (online) {
    elements.offlineToggle.textContent = 'Online';
    elements.offlineToggle.classList.add('online-pill');
    elements.aiStatus.textContent = 'Connected. Choose one focused action, and Monarch Mind stays out of the way.';
    elements.editorStatus.textContent = 'Autosaving locally. AI connected and ready.';
    elements.syncStatus.textContent = 'Local first. Cloud and AI are available right now.';
  } else {
    elements.offlineToggle.textContent = 'Offline';
    elements.offlineToggle.classList.add('offline-pill');
    elements.aiStatus.textContent = 'You are offline. Writing, links, flashcards, and lesson views still work. AI actions return when the connection is back.';
    elements.editorStatus.textContent = 'Autosaving locally. AI features return when connected.';
    elements.syncStatus.textContent = 'Local only for now. Your notes stay available without network access.';
  }
  elements.aiActions.querySelectorAll('.ai-action').forEach((button) => { button.disabled = !online; });
}

async function verifyConnection(showToastMessage = false) {
  appState.onlineStatus = 'checking';
  refreshAiStatus();
  if (!navigator.onLine) {
    appState.onlineStatus = 'offline';
    refreshAiStatus();
    if (showToastMessage) showToast('Browser reports you are offline.');
    return;
  }
  if (window.location.protocol === 'file:') {
    appState.onlineStatus = 'online';
    refreshAiStatus();
    if (showToastMessage) showToast('Running locally from file preview.');
    return;
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 2500);
  try {
    const response = await fetch(`./manifest.webmanifest?ts=${Date.now()}`, { cache: 'no-store', signal: controller.signal });
    appState.onlineStatus = response.ok ? 'online' : 'offline';
  } catch (error) {
    appState.onlineStatus = 'offline';
  } finally {
    clearTimeout(timeout);
    appState.lastConnectionCheck = Date.now();
    refreshAiStatus();
    if (showToastMessage) showToast(appState.onlineStatus === 'online' ? 'Connection looks healthy.' : 'Still offline. Local tools remain active.');
  }
}

function renderAiActions() {
  elements.aiActions.innerHTML = aiActions.map((action) => `<button class="ai-action" type="button" data-action="${action.title}"><strong>${action.title}</strong><p>${action.detail}</p></button>`).join('');
  elements.aiActions.querySelectorAll('.ai-action').forEach((button) => {
    button.addEventListener('click', () => {
      const activeNote = getActiveNote();
      if (!activeNote || appState.onlineStatus !== 'online') {
        showToast('AI waits until a reliable connection is available.');
        return;
      }
      if (button.dataset.action === 'Flashcards') {
        renderFlashcards();
        showToast(`Generated flashcards from ${activeNote.title}.`);
        return;
      }
      if (button.dataset.action === 'Explain') {
        appState.lessonIndex = 0;
        renderLessonSlide();
        elements.lessonModal.classList.remove('hidden');
        showToast(`Built a visual explanation for ${activeNote.title}.`);
        return;
      }
      showToast(`${button.dataset.action} is ready for ${activeNote.title}.`);
    });
  });
}
function handleLaunchParams() {
  const params = new URLSearchParams(window.location.search);
  const action = params.get('action');
  const sharedTitle = params.get('share-title');
  const sharedText = params.get('share-text');
  const sharedUrl = params.get('share-url');
  const protocolValue = params.get('protocol');
  if (action === 'new-note') createNewNote();
  if (action === 'panic-mode') {
    elements.panicModal.classList.remove('hidden');
    buildCrashPlan();
  }
  if (sharedTitle || sharedText || sharedUrl) {
    createNewNote();
    elements.noteTitle.value = sharedTitle || 'Shared note';
    elements.noteBody.value = [sharedText, sharedUrl].filter(Boolean).join('\n\n');
    updateActiveNote({ title: elements.noteTitle.value, body: elements.noteBody.value });
    showToast('Shared content loaded into a new note.');
  }
  if (protocolValue) showToast('Protocol launch received.');
}

function registerLaunchQueue() {
  if (!('launchQueue' in window) || typeof window.launchQueue.setConsumer !== 'function') return;
  window.launchQueue.setConsumer(async (launchParams) => {
    if (!launchParams?.files?.length) return;
    const fileHandle = launchParams.files[0];
    const file = await fileHandle.getFile();
    const text = await file.text();
    createNewNote();
    elements.noteTitle.value = file.name.replace(/\.[^.]+$/, '');
    elements.noteBody.value = text;
    updateActiveNote({ title: elements.noteTitle.value, body: elements.noteBody.value });
    showToast(`Loaded ${file.name} into a new note.`);
  });
}

async function registerServiceWorker() {
  if (!('serviceWorker' in navigator) || window.location.protocol === 'file:') return;
  try {
    await navigator.serviceWorker.register('./sw.js');
  } catch (error) {
    console.warn('Service worker registration skipped:', error);
  }
}

function attachEvents() {
  document.getElementById('themeModeButton').addEventListener('click', cycleThemeMode);
  document.getElementById('themePreferenceButton').addEventListener('click', cycleThemeMode);
  document.getElementById('offlineToggle').addEventListener('click', () => verifyConnection(true));
  document.getElementById('aiToggle').addEventListener('click', () => toggleAiSheet(true));
  document.getElementById('closeAiSheet').addEventListener('click', () => toggleAiSheet(false));
  document.getElementById('visualLessonToggle').addEventListener('click', () => {
    appState.lessonIndex = 0;
    renderLessonSlide();
    elements.lessonModal.classList.remove('hidden');
  });
  document.getElementById('closeLessonModal').addEventListener('click', () => { elements.lessonModal.classList.add('hidden'); });
  document.getElementById('lessonPrev').addEventListener('click', () => changeLesson(-1));
  document.getElementById('lessonNext').addEventListener('click', () => changeLesson(1));
  document.getElementById('panicModeToggle').addEventListener('click', () => {
    buildCrashPlan();
    elements.panicModal.classList.remove('hidden');
  });
  document.getElementById('closePanicModal').addEventListener('click', () => { elements.panicModal.classList.add('hidden'); });
  document.getElementById('generatePlanButton').addEventListener('click', () => { buildCrashPlan(); showToast('Crash plan refreshed.'); });
  document.getElementById('newNoteButton').addEventListener('click', createNewNote);
  document.getElementById('settingsToggle').addEventListener('click', toggleSettingsPanel);
  document.getElementById('byokToggle').addEventListener('change', (event) => { elements.apiKeyField.classList.toggle('hidden', !event.target.checked); });
  document.getElementById('studentModeToggle').addEventListener('change', toggleStudentMode);
  document.getElementById('focusGraphButton').addEventListener('click', () => { renderGraph(); showToast('Showing the strongest knowledge links.'); });
  document.getElementById('viewAllButton').addEventListener('click', () => {
    appState.folderFilter = '';
    appState.searchTerm = '';
    elements.searchInput.value = '';
    renderSmartFolders();
    renderNotes();
    showToast('Filters cleared.');
  });
  elements.searchInput.addEventListener('input', (event) => {
    appState.searchTerm = event.target.value;
    renderNotes();
    const first = notes.find((note) => {
      const haystack = `${note.title} ${note.body}`.toLowerCase();
      const matchesSearch = !appState.searchTerm || haystack.includes(appState.searchTerm.toLowerCase());
      const matchesFolder = !appState.folderFilter || inferCategories(note).includes(appState.folderFilter);
      return matchesSearch && matchesFolder;
    });
    if (first) openNote(first.id);
  });
  elements.noteTitle.addEventListener('input', (event) => { updateActiveNote({ title: event.target.value || 'Untitled note' }); });
  elements.noteBody.addEventListener('input', (event) => { updateActiveNote({ body: event.target.value }); });
  window.addEventListener('online', () => verifyConnection());
  window.addEventListener('offline', () => verifyConnection());
}

async function initialize() {
  renderAiActions();
  renderSmartFolders();
  renderNotes();
  applyTheme();
  attachEvents();
  if (!appState.activeNoteId && notes[0]) appState.activeNoteId = notes[0].id;
  if (appState.activeNoteId) openNote(appState.activeNoteId);
  buildCrashPlan();
  handleLaunchParams();
  registerLaunchQueue();
  await verifyConnection();
  registerServiceWorker();
  if (window.location.protocol !== 'file:') setInterval(() => verifyConnection(), 30000);
}

initialize();
